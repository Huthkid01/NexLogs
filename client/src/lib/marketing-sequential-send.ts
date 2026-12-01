import { supabase } from '@/lib/supabase';
import { touchSessionActivity } from '@/lib/session-idle';
import type { MarketingSendProgressItem, MarketingSendRecipient } from '@/lib/marketing-send-recipients';

/** Send this many emails, then pause before the next batch. */
export const EMAIL_SEND_BATCH_SIZE = 20;
/** Pause between batches (after every 20 sends). */
export const EMAIL_SEND_BATCH_PAUSE_MS = 10_000;
/**
 * Gap between each individual email within a batch.
 */
export const EMAIL_SEND_BETWEEN_MS = 2_000;

export function emailSendPacingSummary() {
  const betweenSec = EMAIL_SEND_BETWEEN_MS / 1000;
  const batchPauseSec = EMAIL_SEND_BATCH_PAUSE_MS / 1000;
  return `${betweenSec} seconds between each email, ${EMAIL_SEND_BATCH_SIZE} per batch, then a ${batchPauseSec} second pause`;
}

export interface SequentialSendResult {
  sentCount: number;
  failedCount: number;
  failures: string[];
  cancelled: boolean;
}

export interface SequentialSendProgressInfo {
  mode: 'sending' | 'pausing';
  /** Seconds left in the batch pause (only when mode is pausing). */
  pauseSecondsLeft?: number;
  /** 1-based batch number currently being sent or just completed. */
  batchNumber: number;
  /** Total batches for this campaign. */
  totalBatches: number;
  /** How many emails finished in the current batch (0–batch size). */
  sentInBatch: number;
}

export class EmailSendCancelledError extends Error {
  constructor() {
    super('Sending cancelled');
    this.name = 'EmailSendCancelledError';
  }
}

function assertNotCancelled(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new EmailSendCancelledError();
  }
}

function localTick(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new EmailSendCancelledError());
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      reject(new EmailSendCancelledError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Delay that keeps working when the Nexlogs tab is in the background.
 * Browser setTimeout is throttled off-tab; awaiting an edge function is not.
 */
async function sleep(
  ms: number,
  signal?: AbortSignal,
  onTick?: (secondsLeft: number) => void,
) {
  if (ms <= 0) return;
  assertNotCancelled(signal);
  touchSessionActivity();

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    throw new Error('Your session expired. Log in again and retry.');
  }

  const startedAt = Date.now();
  let settled = false;
  let invokeError: unknown = null;

  const pacePromise = supabase.functions
    .invoke('marketing-send-pace', { body: { ms } })
    .then((result) => {
      settled = true;
      if (result.error || !result.data?.ok) {
        invokeError = result.error ?? new Error('Pace wait failed');
      }
    })
    .catch((error) => {
      settled = true;
      invokeError = error;
    });

  while (!settled) {
    assertNotCancelled(signal);
    const remaining = Math.max(0, ms - (Date.now() - startedAt));
    onTick?.(Math.max(1, Math.ceil(remaining / 1000)));
    touchSessionActivity();

    if (remaining <= 0) {
      // Server should finish shortly; don't spin.
      await Promise.race([pacePromise, localTick(250, signal)]);
      continue;
    }

    await Promise.race([
      pacePromise,
      localTick(Math.min(1000, remaining), signal),
    ]);
  }

  assertNotCancelled(signal);

  if (invokeError) {
    // Fallback if pace function is missing/undeployed: finish remaining wait locally.
    const remaining = Math.max(0, ms - (Date.now() - startedAt));
    if (remaining > 0) {
      await localTick(remaining, signal);
    }
  }
}

export async function runSequentialEmailSend<TPayload>(options: {
  recipients: MarketingSendRecipient[];
  buildPayload: (recipient: MarketingSendRecipient) => TPayload;
  send: (recipient: MarketingSendRecipient, payload: TPayload) => Promise<void>;
  onProgress: (
    items: MarketingSendProgressItem[],
    currentEmail: string | null,
    info: SequentialSendProgressInfo,
  ) => void;
  signal?: AbortSignal;
  batchSize?: number;
  batchPauseMs?: number;
  betweenEmailMs?: number;
}): Promise<SequentialSendResult> {
  const {
    recipients,
    buildPayload,
    send,
    onProgress,
    signal,
    batchSize = EMAIL_SEND_BATCH_SIZE,
    batchPauseMs = EMAIL_SEND_BATCH_PAUSE_MS,
    betweenEmailMs = EMAIL_SEND_BETWEEN_MS,
  } = options;

  const items: MarketingSendProgressItem[] = recipients.map((recipient) => ({
    ...recipient,
    status: 'pending',
  }));

  let sentCount = 0;
  let failedCount = 0;
  const failures: string[] = [];
  const totalBatches = Math.max(1, Math.ceil(recipients.length / batchSize));

  const publish = (
    currentEmail: string | null,
    info: SequentialSendProgressInfo,
  ) => {
    touchSessionActivity();
    onProgress(
      items.map((item) => ({ ...item })),
      currentEmail,
      info,
    );
  };

  publish(null, {
    mode: 'sending',
    batchNumber: 1,
    totalBatches,
    sentInBatch: 0,
  });

  try {
    for (let index = 0; index < recipients.length; index += 1) {
      assertNotCancelled(signal);

      const batchNumber = Math.floor(index / batchSize) + 1;
      const indexInBatch = index % batchSize;

      // After every full batch, pause before starting the next batch.
      if (index > 0 && indexInBatch === 0 && batchPauseMs > 0) {
        await sleep(batchPauseMs, signal, (pauseSecondsLeft) => {
          publish(null, {
            mode: 'pausing',
            pauseSecondsLeft,
            batchNumber,
            totalBatches,
            sentInBatch: 0,
          });
        });
      }

      assertNotCancelled(signal);

      const recipient = recipients[index];
      items[index] = { ...items[index], status: 'sending', error: undefined };
      publish(recipient.email, {
        mode: 'sending',
        batchNumber,
        totalBatches,
        sentInBatch: indexInBatch,
      });

      try {
        const payload = buildPayload(recipient);
        await send(recipient, payload);
        assertNotCancelled(signal);
        items[index] = { ...items[index], status: 'sent' };
        sentCount += 1;
      } catch (error) {
        if (error instanceof EmailSendCancelledError) throw error;
        const message = error instanceof Error ? error.message : 'Send failed';
        items[index] = { ...items[index], status: 'failed', error: message };
        failedCount += 1;
        failures.push(`${recipient.email}: ${message}`);
      }

      publish(null, {
        mode: 'sending',
        batchNumber,
        totalBatches,
        sentInBatch: indexInBatch + 1,
      });

      // Human-like gap between every email (batch pause already covers the batch boundary).
      if (index < recipients.length - 1 && betweenEmailMs > 0 && indexInBatch + 1 < batchSize) {
        await sleep(betweenEmailMs, signal);
      }
    }

    return { sentCount, failedCount, failures, cancelled: false };
  } catch (error) {
    if (error instanceof EmailSendCancelledError || signal?.aborted) {
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].status === 'sending') {
          items[i] = { ...items[i], status: 'pending', error: undefined };
        }
      }
      publish(null, {
        mode: 'sending',
        batchNumber: Math.max(1, Math.ceil((sentCount + failedCount) / batchSize)),
        totalBatches,
        sentInBatch: (sentCount + failedCount) % batchSize,
      });
      return { sentCount, failedCount, failures, cancelled: true };
    }
    throw error;
  }
}
