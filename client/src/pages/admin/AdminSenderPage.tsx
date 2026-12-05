import { useEffect, useMemo, useRef, useState } from 'react';
import type { BroadcastRecipientSelection } from '@/components/admin/BroadcastRecipientPicker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { History, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { broadcastTemplateRequiresProducts } from '@/lib/broadcast-message-templates';
import { BroadcastComposer } from '@/components/admin/BroadcastComposer';
import { BroadcastPreviewModal } from '@/components/admin/BroadcastPreviewModal';
import {
  BroadcastSendFlowModal,
  type BroadcastSendPhase,
} from '@/components/admin/BroadcastSendFlowModal';
import { HtmlCampaignComposer } from '@/components/admin/HtmlCampaignComposer';
import { HtmlCampaignPreviewModal } from '@/components/admin/HtmlCampaignPreviewModal';
import { EmailMarketingOverview } from '@/components/admin/EmailMarketingOverview';
import { MarketingSmtpManager } from '@/components/admin/MarketingSmtpManager';
import { useBroadcastDeliverability } from '@/components/admin/BroadcastEmailPreview';
import { useHtmlCampaignDeliverability } from '@/components/admin/HtmlCampaignEmailPreview';
import { useEmailSenderState } from '@/contexts/EmailSenderStateContext';
import { useTheme } from '@/hooks/useTheme';
import { broadcastEmailService, htmlCampaignService, marketingTrackingService } from '@/services';
import type { BroadcastEmailPayload, EmailBroadcastRecord } from '@/services/broadcast-email.service';
import type { EmailCampaignRecord } from '@/services/html-campaign.service';
import { productService } from '@/services';
import { clearBroadcastDraft } from '@/lib/broadcast-draft';
import { clearHtmlCampaignDraft } from '@/lib/html-campaign-draft';
import { buildMarketingRecipientPayload } from '@/lib/marketing-recipient-payload';
import {
  resolveMarketingSendRecipients,
  type MarketingSendProgressItem,
} from '@/lib/marketing-send-recipients';
import { runSequentialEmailSend, type SequentialSendProgressInfo } from '@/lib/marketing-sequential-send';
import type { MarketingSendRecipient } from '@/lib/marketing-send-recipients';
import {
  DEFAULT_MARKETING_SMTP_ID,
  type MarketingSmtpAccount,
} from '@/services/marketing-smtp.service';
import { adminMutedTextClass } from '@/lib/admin-theme';
import { APP_NAME } from '@/constants';
import { cn } from '@/lib/utils';
import type { Product } from '@/types';

const DEFAULT_SUBJECT = `New products available on ${APP_NAME}`;

function resolveBroadcastProducts(
  broadcast: EmailBroadcastRecord,
  allProducts: Product[] | undefined,
) {
  const byId = new Map((allProducts ?? []).map((product) => [product.id, product]));

  return broadcast.product_ids.map((id) => {
    const product = byId.get(id);
    if (product) {
      return { title: product.title, slug: product.slug, price: product.price };
    }
    return { title: 'Removed product', slug: id, price: 0 };
  });
}

export default function AdminSenderPage() {
  const queryClient = useQueryClient();
  const { state, updateBroadcast, updateHtmlCampaign } = useEmailSenderState();
  const {
    subject,
    customMessage,
    templateName: broadcastTemplateName,
    selectedProductIds,
    selectedRecipientIds,
    selectedExternalEmails,
  } = state.broadcast;
  const {
    subject: htmlSubject,
    htmlBody,
    templateName: htmlTemplateName,
    selectedRecipientIds: htmlRecipientIds,
    selectedExternalEmails: htmlExternalEmails,
  } = state.htmlCampaign;

  const [sendFlowOpen, setSendFlowOpen] = useState(false);
  const [sendPhase, setSendPhase] = useState<BroadcastSendPhase>('confirm');
  const [sendError, setSendError] = useState('');
  const [sendResult, setSendResult] = useState({ sentCount: 0, failedCount: 0, cancelled: false });
  const [sendProgress, setSendProgress] = useState<MarketingSendProgressItem[]>([]);
  const [currentSendEmail, setCurrentSendEmail] = useState<string | null>(null);
  const [sendInfo, setSendInfo] = useState<SequentialSendProgressInfo | null>(null);
  const [historyPreview, setHistoryPreview] = useState<EmailBroadcastRecord | null>(null);

  const [htmlSendFlowOpen, setHtmlSendFlowOpen] = useState(false);
  const [htmlSendPhase, setHtmlSendPhase] = useState<BroadcastSendPhase>('confirm');
  const [htmlSendError, setHtmlSendError] = useState('');
  const [htmlSendResult, setHtmlSendResult] = useState({ sentCount: 0, failedCount: 0, cancelled: false });
  const [htmlSendProgress, setHtmlSendProgress] = useState<MarketingSendProgressItem[]>([]);
  const [htmlCurrentSendEmail, setHtmlCurrentSendEmail] = useState<string | null>(null);
  const [htmlSendInfo, setHtmlSendInfo] = useState<SequentialSendProgressInfo | null>(null);
  const [htmlHistoryPreview, setHtmlHistoryPreview] = useState<EmailCampaignRecord | null>(null);
  const [htmlRetrying, setHtmlRetrying] = useState(false);
  /** When set, the send modal counts only this many people (used for Retry remaining). */
  const [htmlModalRecipientOverride, setHtmlModalRecipientOverride] = useState<number | null>(null);
  const [broadcastRecipientCount, setBroadcastRecipientCount] = useState(0);
  const [htmlRecipientCount, setHtmlRecipientCount] = useState(0);
  const broadcastSendSelectionRef = useRef<BroadcastRecipientSelection | null>(null);
  const htmlSendSelectionRef = useRef<BroadcastRecipientSelection | null>(null);
  const broadcastAbortRef = useRef<AbortController | null>(null);
  const htmlAbortRef = useRef<AbortController | null>(null);
  const htmlActiveCampaignIdRef = useRef<string | null>(null);
  const [selectedSmtpAccountId, setSelectedSmtpAccountId] = useState(DEFAULT_MARKETING_SMTP_ID);
  const [activeSmtpAccount, setActiveSmtpAccount] = useState<MarketingSmtpAccount | null>(null);
  const [senderTab, setSenderTab] = useState<'compose' | 'smtp' | 'performance'>('compose');
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const senderTabs = [
    { id: 'compose' as const, label: 'Compose' },
    { id: 'smtp' as const, label: 'SMTP accounts' },
    { id: 'performance' as const, label: 'Performance & history' },
  ];

  const fromName = activeSmtpAccount?.from_name || 'Nexlogs';
  const fromAddress = activeSmtpAccount?.from_address || 'support@nexlogs.site';
  const isCampaignSending = sendPhase === 'sending' || htmlSendPhase === 'sending';

  // Keep campaigns moving if the admin switches tabs, and warn before closing the window.
  useEffect(() => {
    if (!isCampaignSending) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    let wakeLock: WakeLockSentinel | null = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Wake Lock is optional (unsupported / permission denied).
      }
    };
    void requestWakeLock();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('visibilitychange', onVisibility);
      void wakeLock?.release().catch(() => undefined);
    };
  }, [isCampaignSending]);

  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: productService.getAllAdmin,
  });

  const { data: contacts, isLoading: contactsLoading } = useQuery({
    queryKey: ['broadcast-contacts'],
    queryFn: broadcastEmailService.getEligibleRecipients,
  });

  const { data: broadcasts, isLoading: broadcastsLoading } = useQuery({
    queryKey: ['email-broadcasts'],
    queryFn: () => broadcastEmailService.getRecentBroadcasts(8),
  });

  const { data: htmlCampaigns, isLoading: htmlCampaignsLoading } = useQuery({
    queryKey: ['email-campaigns'],
    queryFn: () => htmlCampaignService.getRecentCampaigns(8),
  });

  const sendToAll =
    selectedRecipientIds.length > 0 &&
    selectedRecipientIds.length === (contacts?.length ?? 0) &&
    selectedExternalEmails.length === 0;
  const htmlSendToAll =
    htmlRecipientIds.length > 0 &&
    htmlRecipientIds.length === (contacts?.length ?? 0) &&
    htmlExternalEmails.length === 0;
  const sendCount = selectedRecipientIds.length + selectedExternalEmails.length;
  const htmlSendCount = htmlRecipientIds.length + htmlExternalEmails.length;
  const effectiveBroadcastRecipientCount = Math.max(sendCount, broadcastRecipientCount);
  const effectiveHtmlRecipientCount = Math.max(htmlSendCount, htmlRecipientCount);
  const broadcastRequiresProducts = broadcastTemplateRequiresProducts(broadcastTemplateName);
  const deliverability = useBroadcastDeliverability(
    subject,
    customMessage,
    selectedProductIds.length,
    broadcastRequiresProducts,
  );
  const htmlDeliverability = useHtmlCampaignDeliverability(
    htmlSubject,
    htmlBody,
    effectiveHtmlRecipientCount,
  );

  const contactList = contacts ?? [];

  const sendBroadcast = useMutation({
    mutationFn: (payload: BroadcastEmailPayload) => broadcastEmailService.send(payload),
  });

  const canSend =
    effectiveBroadcastRecipientCount > 0 &&
    deliverability.canSend &&
    (broadcastRequiresProducts ? selectedProductIds.length > 0 : true);

  const canSendHtml =
    effectiveHtmlRecipientCount > 0 &&
    htmlDeliverability.canSend;

  const historyPreviewProducts = useMemo(
    () => (historyPreview ? resolveBroadcastProducts(historyPreview, products) : []),
    [historyPreview, products],
  );

  const openSendFlow = () => {
    setSendError('');
    setSendResult({ sentCount: 0, failedCount: 0, cancelled: false });
    setSendProgress([]);
    setCurrentSendEmail(null);
    setSendInfo(null);
    setSendPhase('confirm');
    setSendFlowOpen(true);
  };

  const closeSendFlow = () => {
    if (sendPhase === 'sending') return;
    setSendFlowOpen(false);
    setSendPhase('confirm');
    setSendError('');
    setSendInfo(null);
  };

  const cancelBroadcastSend = () => {
    broadcastAbortRef.current?.abort();
  };

  const openHtmlSendFlow = () => {
    setHtmlSendError('');
    setHtmlSendResult({ sentCount: 0, failedCount: 0, cancelled: false });
    setHtmlSendProgress([]);
    setHtmlCurrentSendEmail(null);
    setHtmlSendInfo(null);
    setHtmlModalRecipientOverride(null);
    setHtmlSendPhase('confirm');
    setHtmlSendFlowOpen(true);
  };

  const closeHtmlSendFlow = () => {
    if (htmlSendPhase === 'sending') return;
    setHtmlSendFlowOpen(false);
    setHtmlSendPhase('confirm');
    setHtmlSendError('');
    setHtmlSendInfo(null);
    setHtmlModalRecipientOverride(null);
    setHtmlRetrying(false);
  };

  const cancelHtmlSend = () => {
    htmlAbortRef.current?.abort();
  };

  const buildSingleRecipientPayload = (recipient: MarketingSendRecipient) => {
    if (recipient.userId) {
      return {
        recipient_user_ids: [recipient.userId],
        recipient_emails: undefined,
        send_to_all: false as const,
      };
    }

    return {
      recipient_user_ids: undefined,
      recipient_emails: [recipient.email],
      send_to_all: false as const,
    };
  };

  const handleConfirmSend = async () => {
    setSendPhase('sending');
    const abortController = new AbortController();
    broadcastAbortRef.current = abortController;
    try {
      const selection = broadcastSendSelectionRef.current;
      const userIds = selection?.userIds ?? selectedRecipientIds;
      const externalEmails = selection?.externalEmails ?? selectedExternalEmails;
      const recipientPayload = buildMarketingRecipientPayload(
        contactList,
        userIds,
        externalEmails,
        sendToAll,
      );
      const recipients = resolveMarketingSendRecipients(
        contactList,
        userIds,
        externalEmails,
        sendToAll,
      );

      if (!recipients.length) {
        throw new Error('Add at least one recipient in the To field.');
      }

      setSendProgress(recipients.map((recipient) => ({ ...recipient, status: 'pending' })));

      const subject = deliverability.sanitizedSubject || DEFAULT_SUBJECT;
      const customMessage = deliverability.sanitizedMessage || undefined;

      const batchId = await broadcastEmailService.createBroadcastDraft({
        subject,
        product_ids: selectedProductIds,
        custom_message: customMessage ?? null,
        recipient_count: recipients.length,
        recipient_user_ids: recipientPayload.recipient_user_ids,
        recipient_emails: recipientPayload.recipient_emails,
      });

      const result = await runSequentialEmailSend({
        recipients,
        signal: abortController.signal,
        buildPayload: (recipient) => ({
          product_ids: selectedProductIds,
          subject,
          custom_message: customMessage,
          skip_history: true,
          smtp_account_id:
            selectedSmtpAccountId === DEFAULT_MARKETING_SMTP_ID ? null : selectedSmtpAccountId,
          ...buildSingleRecipientPayload(recipient),
        }),
        send: async (recipient, payload) => {
          const sendRecord = await marketingTrackingService.createSend({
            source_type: 'broadcast',
            source_id: batchId,
            recipient_email: recipient.email,
            recipient_user_id: recipient.userId,
          });
          try {
            await sendBroadcast.mutateAsync({
              ...payload,
              tracking_token: sendRecord.tracking_token,
            });
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Send failed';
            await marketingTrackingService.markSendFailed(sendRecord.tracking_token, message);
            throw error;
          }
        },
        onProgress: (items, currentEmail, info) => {
          setSendProgress(items);
          setCurrentSendEmail(currentEmail);
          setSendInfo(info);
        },
      });

      await broadcastEmailService.finalizeBroadcast(batchId, {
        sent_count: result.sentCount,
        failed_count: result.failedCount,
      });

      void queryClient.invalidateQueries({ queryKey: ['email-broadcasts'] });
      void queryClient.invalidateQueries({ queryKey: ['email-marketing-overview'] });
      clearBroadcastDraft();
      setSendResult({
        sentCount: result.sentCount,
        failedCount: result.failedCount,
        cancelled: result.cancelled,
      });
      setSendPhase('success');
      if (result.cancelled) {
        toast.message(`Sending cancelled. ${result.sentCount} email(s) already sent.`);
      } else if (result.failedCount > 0) {
        toast.warning(`Sent ${result.sentCount} emails. ${result.failedCount} failed.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send announcement';
      setSendError(message);
      setSendPhase('error');
      toast.error(message);
    } finally {
      broadcastAbortRef.current = null;
      setCurrentSendEmail(null);
      setSendInfo(null);
    }
  };

  const refreshHtmlProgressFromServer = async (
    campaignId: string,
    recipients: MarketingSendRecipient[],
    options?: { countOnlyListed?: boolean },
  ) => {
    const [campaign, sends] = await Promise.all([
      htmlCampaignService.getCampaign(campaignId),
      marketingTrackingService.getSendsForBatch('campaign', campaignId),
    ]);

    const statusByEmail = new Map(
      sends.map((send) => [send.recipient_email.trim().toLowerCase(), send.send_status] as const),
    );

    const progressItems = recipients.map((recipient) => {
      const status = statusByEmail.get(recipient.email.trim().toLowerCase());
      if (status === 'sent' || status === 'failed') {
        return { ...recipient, status };
      }
      return { ...recipient, status: 'pending' as const };
    });

    setHtmlSendProgress(progressItems);

    const trackedSent = sends.filter((row) => row.send_status === 'sent').length;
    const trackedFailed = sends.filter((row) => row.send_status === 'failed').length;
    const listedSent = progressItems.filter((row) => row.status === 'sent').length;
    const listedFailed = progressItems.filter((row) => row.status === 'failed').length;

    // Retry modal should only count the remaining people shown — not the whole campaign.
    const sentCount = options?.countOnlyListed
      ? listedSent
      : Math.max(campaign?.sent_count ?? 0, trackedSent);
    const failedCount = options?.countOnlyListed
      ? listedFailed
      : Math.max(campaign?.failed_count ?? 0, trackedFailed);

    setHtmlSendResult((prev) => ({
      ...prev,
      sentCount,
      failedCount,
    }));
    setHtmlSendInfo({
      mode: 'sending',
      batchNumber: 1,
      totalBatches: 1,
      sentInBatch: sentCount,
      pauseSecondsLeft: 0,
    });

    return { sentCount, failedCount, campaign };
  };

  const handleConfirmHtmlSend = async () => {
    setHtmlSendPhase('sending');
    const abortController = new AbortController();
    htmlAbortRef.current = abortController;
    let batchId: string | null = null;

    const selection = htmlSendSelectionRef.current;
    const userIds = selection?.userIds ?? htmlRecipientIds;
    const externalEmails = selection?.externalEmails ?? htmlExternalEmails;
    const recipients = resolveMarketingSendRecipients(
      contactList,
      userIds,
      externalEmails,
      htmlSendToAll,
    );

    try {
      if (!recipients.length) {
        throw new Error('Add at least one recipient in the To field.');
      }

      setHtmlSendProgress(recipients.map((recipient) => ({ ...recipient, status: 'pending' })));

      const subject = htmlDeliverability.sanitizedSubject || htmlSubject.trim();
      const sanitizedHtmlBody = htmlDeliverability.sanitizedHtml || htmlBody;

      // Always persist the concrete recipient list (even for "send to all") so Retry works later.
      batchId = await htmlCampaignService.createCampaignDraft({
        subject,
        html_body: sanitizedHtmlBody,
        template_name: htmlTemplateName,
        recipient_count: recipients.length,
        recipient_user_ids: recipients
          .map((recipient) => recipient.userId)
          .filter((id): id is string => Boolean(id)),
        recipient_emails: recipients
          .filter((recipient) => !recipient.userId)
          .map((recipient) => recipient.email),
      });
      htmlActiveCampaignIdRef.current = batchId;

      const pollId = window.setInterval(() => {
        if (!batchId) return;
        void refreshHtmlProgressFromServer(batchId, recipients).catch(() => {
          // Ignore transient poll errors while the edge function is working.
        });
      }, 2500);

      let result;
      try {
        result = await htmlCampaignService.sendCampaignToCompletion(batchId, {
          smtp_account_id:
            selectedSmtpAccountId === DEFAULT_MARKETING_SMTP_ID ? null : selectedSmtpAccountId,
          signal: abortController.signal,
          onProgress: (chunk) => {
            setHtmlSendResult({
              sentCount: chunk.sent_count ?? 0,
              failedCount: chunk.failed_count ?? 0,
              cancelled: false,
            });
            void refreshHtmlProgressFromServer(batchId!, recipients);
          },
        });
      } finally {
        window.clearInterval(pollId);
      }

      const synced = await refreshHtmlProgressFromServer(batchId, recipients);
      const cancelled = abortController.signal.aborted && Boolean(result.incomplete);
      const sentCount = synced.sentCount;
      const failedCount = synced.failedCount;

      void queryClient.invalidateQueries({ queryKey: ['email-campaigns'] });
      void queryClient.invalidateQueries({ queryKey: ['email-marketing-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['email-campaign-delivery', batchId] });
      clearHtmlCampaignDraft();
      setHtmlSendResult({
        sentCount,
        failedCount,
        cancelled,
      });
      setHtmlSendPhase('success');
      if (cancelled) {
        toast.message(
          `Stopped after this chunk. ${sentCount} email(s) already sent — use Retry remaining in history for the rest.`,
        );
      } else if (result.incomplete) {
        toast.message(
          `Partial send saved (${sentCount}/${recipients.length}). Open the campaign and tap Retry remaining.`,
        );
      } else if (failedCount > 0) {
        toast.warning(`Sent ${sentCount} emails. ${failedCount} failed.`);
      }
    } catch (error) {
      // Even if the browser request failed, the server may have progressed — sync counters.
      if (batchId) {
        try {
          const synced = await refreshHtmlProgressFromServer(batchId, recipients);
          void queryClient.invalidateQueries({ queryKey: ['email-campaigns'] });
          void queryClient.invalidateQueries({ queryKey: ['email-marketing-overview'] });
          void queryClient.invalidateQueries({ queryKey: ['email-campaign-delivery', batchId] });
          if (synced.sentCount > 0) {
            setHtmlSendResult({
              sentCount: synced.sentCount,
              failedCount: synced.failedCount,
              cancelled: false,
            });
            setHtmlSendPhase('success');
            toast.message(
              `Network interrupted after ${synced.sentCount} send(s). Open the campaign and tap Retry remaining for the rest.`,
            );
            return;
          }
        } catch {
          // Fall through to error UI.
        }
      }
      const message = error instanceof Error ? error.message : 'Failed to send HTML campaign';
      setHtmlSendError(message);
      setHtmlSendPhase('error');
      toast.error(message);
    } finally {
      htmlAbortRef.current = null;
      htmlActiveCampaignIdRef.current = null;
      setHtmlCurrentSendEmail(null);
      setHtmlSendInfo(null);
    }
  };

  const handleHtmlRetryRemaining = async () => {
    if (!htmlHistoryPreview || htmlRetrying || htmlSendPhase === 'sending') return;
    const campaign = htmlHistoryPreview;
    const listsEmpty =
      !(campaign.recipient_user_ids?.length) && !(campaign.recipient_emails?.length);

    const abortController = new AbortController();
    htmlAbortRef.current = abortController;
    htmlActiveCampaignIdRef.current = campaign.id;
    let pollId = 0;

    try {
      const deliverySends = await marketingTrackingService.getSendsForBatch('campaign', campaign.id);
      const delivered = new Set(
        deliverySends
          .filter((send) => send.send_status === 'sent')
          .map((send) => send.recipient_email.trim().toLowerCase()),
      );

      let remainingRecipients: MarketingSendRecipient[] = [];
      if (listsEmpty) {
        // Prefer tracking rows that never completed, then include contacts not delivered yet
        // (including people who signed up after the original "send to all" finished).
        const unfinishedFromTracking = deliverySends
          .filter((send) => send.send_status !== 'sent')
          .map((send) => {
            const email = send.recipient_email.trim().toLowerCase();
            const contact = contactList.find((entry) => entry.email.trim().toLowerCase() === email);
            return {
              email,
              userId: send.recipient_user_id ?? contact?.id,
              displayName: contact?.fullName || email.split('@')[0],
            };
          });

        const unfinishedEmails = new Set(unfinishedFromTracking.map((row) => row.email));
        const neverAttempted = contactList
          .filter((contact) => {
            const email = contact.email.trim().toLowerCase();
            return Boolean(email) && !delivered.has(email) && !unfinishedEmails.has(email);
          })
          .map((contact) => ({
            email: contact.email.trim().toLowerCase(),
            userId: contact.id,
            displayName: contact.fullName,
          }));

        const byEmail = new Map<string, MarketingSendRecipient>();
        for (const row of [...unfinishedFromTracking, ...neverAttempted]) {
          if (!byEmail.has(row.email)) byEmail.set(row.email, row);
        }
        remainingRecipients = [...byEmail.values()];
      } else {
        const intended = resolveMarketingSendRecipients(
          contactList,
          campaign.recipient_user_ids ?? [],
          campaign.recipient_emails ?? [],
          false,
        );
        const intendedRemaining = intended.filter(
          (recipient) => !delivered.has(recipient.email.trim().toLowerCase()),
        );
        // Also allow retrying new signups who were never on the stored campaign list.
        const intendedEmails = new Set(
          intended.map((recipient) => recipient.email.trim().toLowerCase()),
        );
        const newSignups = contactList
          .filter((contact) => {
            const email = contact.email.trim().toLowerCase();
            return Boolean(email) && !intendedEmails.has(email) && !delivered.has(email);
          })
          .map((contact) => ({
            email: contact.email.trim().toLowerCase(),
            userId: contact.id,
            displayName: contact.fullName,
          }));
        remainingRecipients = [...intendedRemaining, ...newSignups];
      }

      if (!remainingRecipients.length) {
        toast.message('Nothing left to retry — everyone on this list was already delivered.');
        return;
      }

      // Open modal only with the unsent people (not the full 196).
      setHtmlHistoryPreview(null);
      setHtmlRetrying(true);
      setHtmlSendError('');
      setHtmlSendResult({ sentCount: 0, failedCount: 0, cancelled: false });
      setHtmlModalRecipientOverride(remainingRecipients.length);
      setHtmlSendProgress(remainingRecipients.map((recipient) => ({ ...recipient, status: 'pending' })));
      setHtmlCurrentSendEmail(null);
      setHtmlSendInfo(null);
      setHtmlSendPhase('sending');
      setHtmlSendFlowOpen(true);

      pollId = window.setInterval(() => {
        void refreshHtmlProgressFromServer(campaign.id, remainingRecipients, {
          countOnlyListed: true,
        }).catch(() => {
          // Ignore transient poll errors while the edge function is working.
        });
      }, 2500);

      const retryUserIds = remainingRecipients
        .map((recipient) => recipient.userId)
        .filter((id): id is string => Boolean(id));
      const retryExternalEmails = remainingRecipients
        .filter((recipient) => !recipient.userId)
        .map((recipient) => recipient.email);

      const result = await htmlCampaignService.sendCampaignToCompletion(campaign.id, {
        smtp_account_id:
          selectedSmtpAccountId === DEFAULT_MARKETING_SMTP_ID ? null : selectedSmtpAccountId,
        // Empty-list campaigns: re-resolve all contacts and skip already delivered.
        // Stored-list campaigns: pass remaining + new signups so they are included.
        send_to_all: listsEmpty || undefined,
        recipient_user_ids: listsEmpty ? undefined : retryUserIds,
        recipient_emails: listsEmpty ? undefined : retryExternalEmails,
        signal: abortController.signal,
        onProgress: () => {
          void refreshHtmlProgressFromServer(campaign.id, remainingRecipients, {
            countOnlyListed: true,
          });
        },
      });

      const synced = await refreshHtmlProgressFromServer(campaign.id, remainingRecipients, {
        countOnlyListed: true,
      });
      const cancelled = abortController.signal.aborted && Boolean(result.incomplete);
      setHtmlSendResult({
        sentCount: synced.sentCount,
        failedCount: synced.failedCount,
        cancelled,
      });
      setHtmlSendPhase('success');

      void queryClient.invalidateQueries({ queryKey: ['email-campaigns'] });
      void queryClient.invalidateQueries({ queryKey: ['email-marketing-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['email-campaign-delivery', campaign.id] });

      if (cancelled) {
        toast.message(
          `Stopped after this chunk. ${synced.sentCount} of the remaining delivered — Retry again for the rest.`,
        );
      } else if (result.incomplete) {
        toast.message(
          `Partial retry saved (${synced.sentCount} of remaining). Open the campaign and Retry again if anyone remains.`,
        );
      } else if (synced.failedCount > 0) {
        toast.warning(
          `Retry finished. ${synced.sentCount} of remaining delivered, ${synced.failedCount} failed.`,
        );
      } else {
        toast.success(`Retry complete. ${synced.sentCount} remaining contact(s) delivered.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Retry failed';
      setHtmlSendError(message);
      setHtmlSendPhase('error');
      setHtmlSendFlowOpen(true);
      toast.error(message);
    } finally {
      if (pollId) window.clearInterval(pollId);
      htmlAbortRef.current = null;
      htmlActiveCampaignIdRef.current = null;
      setHtmlRetrying(false);
      setHtmlCurrentSendEmail(null);
      setHtmlSendInfo(null);
    }
  };

  const handleBroadcastResendToMissing = (ids: string[]) => {
    if (!historyPreview || !ids.length) return;
    updateBroadcast({
      subject: historyPreview.subject,
      customMessage: historyPreview.custom_message || '',
      selectedProductIds: historyPreview.product_ids,
      selectedRecipientIds: ids,
      minimized: false,
      expanded: true,
    });
    setHistoryPreview(null);
    toast.success(`Loaded ${ids.length} contact(s) in the product announcement composer.`);
  };

  const handleHtmlResendToMissing = (ids: string[]) => {
    if (!htmlHistoryPreview || !ids.length) return;
    updateHtmlCampaign({
      subject: htmlHistoryPreview.subject,
      htmlBody: htmlHistoryPreview.html_body,
      templateName: htmlHistoryPreview.template_name || htmlTemplateName,
      selectedRecipientIds: ids,
      minimized: false,
      expanded: true,
    });
    setHtmlHistoryPreview(null);
    toast.success(`Loaded ${ids.length} contact(s) in the HTML campaign composer.`);
  };

  return (
    <div className={cn('space-y-6', isDark ? 'text-slate-100' : 'text-slate-900')}>
      <div className="space-y-2">
        <h1 className="admin-heading text-3xl font-semibold sm:text-4xl">Email Sender</h1>
        <p className={cn('max-w-2xl text-sm leading-relaxed', adminMutedTextClass(isDark))}>
          Compose like Gmail, send through your chosen marketing SMTP, and keep activation emails on the system account.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {senderTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSenderTab(tab.id)}
            className={cn(
              'rounded-xl px-3.5 py-2 text-sm font-medium transition-colors',
              senderTab === tab.id
                ? isDark
                  ? 'bg-[#2d1a0f] text-orange-100'
                  : 'bg-[#fff3eb] text-[#f26522]'
                : isDark
                  ? 'text-slate-400 hover:bg-[#0d1b2d] hover:text-orange-100'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#f26522]',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {senderTab === 'smtp' ? (
        <MarketingSmtpManager
          selectedSmtpAccountId={selectedSmtpAccountId}
          onSelectedSmtpAccountIdChange={setSelectedSmtpAccountId}
          onActiveAccountChange={setActiveSmtpAccount}
        />
      ) : null}

      {senderTab === 'compose' ? (
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Compose</h2>
            <p className={cn('mt-0.5 text-sm', adminMutedTextClass(isDark))}>
              Open a composer to write, preview, and send. SMTP is managed in the SMTP accounts tab.
            </p>
          </div>
        </div>
        {/* Keep SMTP manager mounted so the active from-address stays available while composing. */}
        <div className="hidden">
          <MarketingSmtpManager
            selectedSmtpAccountId={selectedSmtpAccountId}
            onSelectedSmtpAccountIdChange={setSelectedSmtpAccountId}
            onActiveAccountChange={setActiveSmtpAccount}
          />
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <BroadcastComposer
            contacts={contactList}
            contactsLoading={contactsLoading}
            products={products ?? []}
            productsLoading={productsLoading}
            subject={subject}
            onSubjectChange={(value) => updateBroadcast({ subject: value })}
            customMessage={customMessage}
            onCustomMessageChange={(value) => updateBroadcast({ customMessage: value })}
            templateName={broadcastTemplateName}
            onTemplateNameChange={(value) => updateBroadcast({ templateName: value })}
            selectedProductIds={selectedProductIds}
            onSelectedProductIdsChange={(ids) => updateBroadcast({ selectedProductIds: ids })}
            selectedRecipientIds={selectedRecipientIds}
            onSelectedRecipientIdsChange={(ids) => updateBroadcast({ selectedRecipientIds: ids })}
            selectedExternalEmails={selectedExternalEmails}
            onSelectedExternalEmailsChange={(emails) => updateBroadcast({ selectedExternalEmails: emails })}
            onRecipientCountChange={setBroadcastRecipientCount}
            onPrepareSend={(selection) => {
              broadcastSendSelectionRef.current = selection;
            }}
            onSend={openSendFlow}
            sending={sendPhase === 'sending'}
            canSend={canSend}
            fromName={fromName}
            fromAddress={fromAddress}
          />

          <HtmlCampaignComposer
            contacts={contactList}
            contactsLoading={contactsLoading}
            subject={htmlSubject}
            onSubjectChange={(value) => updateHtmlCampaign({ subject: value })}
            htmlBody={htmlBody}
            onHtmlBodyChange={(value) => updateHtmlCampaign({ htmlBody: value })}
            templateName={htmlTemplateName}
            onTemplateNameChange={(value) => updateHtmlCampaign({ templateName: value })}
            selectedRecipientIds={htmlRecipientIds}
            onSelectedRecipientIdsChange={(ids) => updateHtmlCampaign({ selectedRecipientIds: ids })}
            selectedExternalEmails={htmlExternalEmails}
            onSelectedExternalEmailsChange={(emails) => updateHtmlCampaign({ selectedExternalEmails: emails })}
            onRecipientCountChange={setHtmlRecipientCount}
            onPrepareSend={(selection) => {
              htmlSendSelectionRef.current = selection;
            }}
            onSend={openHtmlSendFlow}
            sending={htmlSendPhase === 'sending'}
            canSend={canSendHtml}
            fromName={fromName}
            fromAddress={fromAddress}
          />
        </div>
      </section>
      ) : null}

      {senderTab === 'performance' ? (
      <>
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Performance</h2>
          <p className={cn('mt-0.5 text-sm', adminMutedTextClass(isDark))}>
            Opens and clicks from tracked marketing sends.
          </p>
        </div>
        <EmailMarketingOverview />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Recent sends</h2>
          <p className={cn('mt-0.5 text-sm', adminMutedTextClass(isDark))}>
            Preview past broadcasts and campaigns, retry remaining HTML recipients, or email new signups.
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="h-4 w-4 text-[#f26522]" />
              Product broadcasts
            </CardTitle>
            <CardDescription>Click a broadcast to preview it or see who received it.</CardDescription>
          </CardHeader>
          <CardContent>
            {broadcastsLoading ? (
              <Skeleton className="h-24" />
            ) : !broadcasts?.length ? (
              <p className="text-sm text-muted-foreground">No product broadcasts sent yet.</p>
            ) : (
              <div className="space-y-2">
                {broadcasts.map((broadcast) => (
                  <button
                    key={broadcast.id}
                    type="button"
                    onClick={() => setHistoryPreview(broadcast)}
                    className={cn(
                      'flex w-full flex-col gap-1 rounded-xl border border-border p-3.5 text-left transition-colors hover:bg-muted/40',
                      'sm:flex-row sm:items-center sm:justify-between',
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{broadcast.subject}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(broadcast.created_at).toLocaleString()} • {broadcast.product_ids.length} products
                      </p>
                    </div>
                    <p className="shrink-0 text-sm tabular-nums">
                      Sent {broadcast.sent_count}/{broadcast.recipient_count}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="h-4 w-4 text-sky-500" />
              HTML campaigns
            </CardTitle>
            <CardDescription>Click a campaign to preview it or see who received it.</CardDescription>
          </CardHeader>
          <CardContent>
            {htmlCampaignsLoading ? (
              <Skeleton className="h-24" />
            ) : !htmlCampaigns?.length ? (
              <p className="text-sm text-muted-foreground">No HTML campaigns sent yet.</p>
            ) : (
              <div className="space-y-2">
                {htmlCampaigns.map((campaign) => (
                  <button
                    key={campaign.id}
                    type="button"
                    onClick={() => setHtmlHistoryPreview(campaign)}
                    className={cn(
                      'flex w-full flex-col gap-1 rounded-xl border border-border p-3.5 text-left transition-colors hover:bg-muted/40',
                      'sm:flex-row sm:items-center sm:justify-between',
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{campaign.subject}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(campaign.created_at).toLocaleString()}
                        {campaign.template_name ? ` • ${campaign.template_name}` : ''}
                      </p>
                      {campaign.sent_count + campaign.failed_count < campaign.recipient_count ? (
                        <p className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                          Incomplete — open to Retry remaining
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 text-sm tabular-nums">
                      Sent {campaign.sent_count}/{campaign.recipient_count}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        </div>
      </section>
      </>
      ) : null}

      <BroadcastPreviewModal
        open={!!historyPreview}
        onClose={() => setHistoryPreview(null)}
        subject={historyPreview?.subject ?? ''}
        customMessage={historyPreview?.custom_message ?? ''}
        products={historyPreviewProducts}
        title="Broadcast preview"
        description={
          historyPreview
            ? `Sent ${historyPreview.sent_count}/${historyPreview.recipient_count} on ${new Date(historyPreview.created_at).toLocaleString()}`
            : undefined
        }
        recipientUserIds={historyPreview?.recipient_user_ids ?? []}
        recipientEmails={historyPreview?.recipient_emails ?? []}
        contacts={contactList}
        failedCount={historyPreview?.failed_count ?? 0}
        onSelectMissingRecipients={handleBroadcastResendToMissing}
      />

      <HtmlCampaignPreviewModal
        open={!!htmlHistoryPreview}
        onClose={() => setHtmlHistoryPreview(null)}
        campaignId={htmlHistoryPreview?.id}
        subject={htmlHistoryPreview?.subject ?? ''}
        htmlBody={htmlHistoryPreview?.html_body ?? ''}
        description={
          htmlHistoryPreview
            ? `Sent ${htmlHistoryPreview.sent_count}/${htmlHistoryPreview.recipient_count} on ${new Date(htmlHistoryPreview.created_at).toLocaleString()}`
            : undefined
        }
        recipientUserIds={htmlHistoryPreview?.recipient_user_ids ?? []}
        recipientEmails={htmlHistoryPreview?.recipient_emails ?? []}
        recipientCount={htmlHistoryPreview?.recipient_count ?? 0}
        contacts={contactList}
        failedCount={htmlHistoryPreview?.failed_count ?? 0}
        onSelectMissingRecipients={handleHtmlResendToMissing}
        onRetryRemaining={() => void handleHtmlRetryRemaining()}
        retrying={htmlRetrying}
      />

      <BroadcastSendFlowModal
        open={sendFlowOpen}
        phase={sendPhase}
        sendCount={Math.max(sendCount, effectiveBroadcastRecipientCount, sendProgress.length)}
        productCount={selectedProductIds.length}
        sentCount={sendResult.sentCount}
        failedCount={sendResult.failedCount}
        cancelled={sendResult.cancelled}
        errorMessage={sendError}
        sendProgress={sendProgress}
        currentSendEmail={currentSendEmail}
        sendInfo={sendInfo}
        onConfirmSend={() => void handleConfirmSend()}
        onCancelSend={cancelBroadcastSend}
        onClose={closeSendFlow}
      />

      <BroadcastSendFlowModal
        open={htmlSendFlowOpen}
        phase={htmlSendPhase}
        sendCount={
          htmlModalRecipientOverride ??
          Math.max(htmlSendCount, effectiveHtmlRecipientCount, htmlSendProgress.length)
        }
        sentCount={htmlSendResult.sentCount}
        failedCount={htmlSendResult.failedCount}
        cancelled={htmlSendResult.cancelled}
        errorMessage={htmlSendError}
        sendProgress={htmlSendProgress}
        currentSendEmail={htmlCurrentSendEmail}
        sendInfo={htmlSendInfo}
        confirmTitle="Send HTML campaign?"
        serverBacked
        onConfirmSend={() => void handleConfirmHtmlSend()}
        onCancelSend={cancelHtmlSend}
        onClose={closeHtmlSendFlow}
      />
    </div>
  );
}
