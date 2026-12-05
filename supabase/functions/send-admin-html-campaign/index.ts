import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  appendUnsubscribeToHtml,
  appendUnsubscribeToText,
  buildOneClickUnsubscribeUrl,
  buildPublicUnsubscribeUrl,
} from '../_shared/marketing-unsubscribe.ts';
import {
  loadUnsubscribeTokensForRecipients,
  parseRecipientEmails,
  resolveMarketingRecipients,
  type MarketingRecipient,
} from '../_shared/marketing-recipients.ts';
import {
  applyEmailTracking,
  buildMarketingTrackUrl,
  markMarketingSendResult,
} from '../_shared/marketing-email-tracking.ts';
import {
  resolveMarketingSmtpConfig,
  sendViaMarketingSmtp,
  type MarketingSmtpConfig,
} from '../_shared/marketing-smtp.ts';
import { prependEmailLogoIfMissing } from '../_shared/email-branding.ts';
import {
  buildDeliverabilityHeaders,
  htmlToPlainText,
  personalizeHtml,
  validateCampaignContent,
} from './deliverability.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, baggage, sentry-trace, traceparent, tracestate',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_RECIPIENTS = 200;
/** Keep SMTP pacing light so one edge invoke can finish most of a ~200-recipient list. */
const SEND_DELAY_MS = 80;
/** Leave headroom under free-tier edge wall-clock (~150s). */
const TIME_BUDGET_MS = 110_000;
const COUNTER_FLUSH_EVERY = 10;

interface HtmlCampaignRequest {
  campaign_id?: string;
  subject?: string;
  html_body?: string;
  template_name?: string;
  recipient_user_ids?: string[];
  recipient_emails?: string[];
  send_to_all?: boolean;
  skip_history?: boolean;
  tracking_token?: string;
  smtp_account_id?: string | null;
  /** When true (default for campaign_id), skip recipients already marked sent. */
  retry_unsent?: boolean;
}

type AdminClient = ReturnType<typeof createClient>;

interface CampaignRow {
  id: string;
  subject: string;
  html_body: string;
  template_name: string | null;
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  recipient_user_ids: string[] | null;
  recipient_emails: string[] | null;
}

interface TrackingRow {
  id: string;
  tracking_token: string;
  recipient_email: string;
  send_status: 'pending' | 'sent' | 'failed';
}

async function sendMail(
  input: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    headers?: Record<string, string>;
  },
  smtp: MarketingSmtpConfig,
) {
  return sendViaMarketingSmtp(input, smtp);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

async function requireAdmin(req: Request) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return { error: jsonResponse({ error: 'Missing authorization header' }, 401) };
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey =
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SERVICE_ROLE_KEY');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return { error: jsonResponse({ error: 'Missing Supabase environment configuration' }, 500) };
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) {
    return { error: jsonResponse({ error: 'Unauthorized' }, 401) };
  }

  const { data: adminProfile, error: adminProfileError } = await adminClient
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .single();

  if (adminProfileError || adminProfile?.role !== 'admin') {
    return { error: jsonResponse({ error: 'Admin access required' }, 403) };
  }

  return { adminClient, userId: authData.user.id };
}

async function loadCampaign(adminClient: AdminClient, campaignId: string): Promise<CampaignRow | null> {
  const { data, error } = await adminClient
    .from('email_campaigns')
    .select(
      'id, subject, html_body, template_name, recipient_count, sent_count, failed_count, recipient_user_ids, recipient_emails',
    )
    .eq('id', campaignId)
    .maybeSingle();

  if (error) throw error;
  return (data as CampaignRow | null) ?? null;
}

async function loadTrackingForCampaign(
  adminClient: AdminClient,
  campaignId: string,
): Promise<TrackingRow[]> {
  const rows: TrackingRow[] = [];
  let offset = 0;
  const pageSize = 500;

  while (true) {
    const { data, error } = await adminClient
      .from('email_marketing_sends')
      .select('id, tracking_token, recipient_email, send_status')
      .eq('source_type', 'campaign')
      .eq('source_id', campaignId)
      .order('created_at', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw error;
    const page = (data ?? []) as TrackingRow[];
    rows.push(...page);
    if (page.length < pageSize) break;
    offset += pageSize;
  }

  return rows;
}

function pickBestTrackingRow(rows: TrackingRow[]): TrackingRow | null {
  if (!rows.length) return null;
  const sent = rows.find((row) => row.send_status === 'sent');
  if (sent) return sent;
  const pending = rows.find((row) => row.send_status === 'pending');
  if (pending) return pending;
  return rows[rows.length - 1] ?? null;
}

async function ensureTrackingRow(
  adminClient: AdminClient,
  campaignId: string,
  recipient: MarketingRecipient,
  existingByEmail: Map<string, TrackingRow[]>,
): Promise<{ token: string; alreadySent: boolean }> {
  const email = normalizeEmail(recipient.email);
  const existing = pickBestTrackingRow(existingByEmail.get(email) ?? []);
  if (existing?.send_status === 'sent') {
    return { token: existing.tracking_token, alreadySent: true };
  }
  if (existing) {
    if (existing.send_status === 'failed') {
      await adminClient
        .from('email_marketing_sends')
        .update({ send_status: 'pending', send_error: null })
        .eq('id', existing.id);
    }
    return { token: existing.tracking_token, alreadySent: false };
  }

  const { data, error } = await adminClient
    .from('email_marketing_sends')
    .insert({
      source_type: 'campaign',
      source_id: campaignId,
      recipient_email: email,
      recipient_user_id: recipient.userId,
      send_status: 'pending',
    })
    .select('id, tracking_token, recipient_email, send_status')
    .single();

  if (error) throw error;
  const created = data as TrackingRow;
  const list = existingByEmail.get(email) ?? [];
  list.push(created);
  existingByEmail.set(email, list);
  return { token: created.tracking_token, alreadySent: false };
}

async function recountAndPersist(
  adminClient: AdminClient,
  campaignId: string,
  recipientCount: number,
) {
  const tracking = await loadTrackingForCampaign(adminClient, campaignId);
  let sent = 0;
  let failed = 0;
  for (const row of tracking) {
    if (row.send_status === 'sent') sent += 1;
    if (row.send_status === 'failed') failed += 1;
  }

  await adminClient
    .from('email_campaigns')
    .update({
      sent_count: sent,
      failed_count: failed,
      recipient_count: Math.max(recipientCount, sent + failed),
    })
    .eq('id', campaignId);

  return { sent, failed, tracked: tracking.length };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const startedAt = Date.now();

  try {
    const auth = await requireAdmin(req);
    if ('error' in auth && auth.error) return auth.error;
    const { adminClient, userId } = auth as { adminClient: AdminClient; userId: string };

    const body = (await req.json()) as HtmlCampaignRequest;
    const campaignId = body.campaign_id?.trim() || '';
    const skipHistory = Boolean(body.skip_history) || Boolean(campaignId);
    const legacyTrackingToken = body.tracking_token?.trim() ?? '';
    const smtpAccountId = body.smtp_account_id?.trim() || null;
    const retryUnsent = body.retry_unsent !== false;
    const templateNameFromBody = body.template_name?.trim() || null;

    let campaign: CampaignRow | null = null;
    if (campaignId) {
      campaign = await loadCampaign(adminClient, campaignId);
      if (!campaign) {
        return jsonResponse({ error: 'Campaign not found' }, 404);
      }
    }

    const rawSubject = (campaign?.subject || body.subject || '').trim();
    const rawHtml = campaign?.html_body || body.html_body || '';
    const validated = validateCampaignContent(rawSubject, rawHtml);
    const subject = validated.sanitizedSubject;
    const appUrl = (Deno.env.get('APP_URL') || Deno.env.get('VITE_APP_URL') || 'https://www.nexlogs.site').replace(
      /\/$/,
      '',
    );
    const appName = Deno.env.get('APP_NAME') || 'Nexlogs';
    const htmlTemplate = prependEmailLogoIfMissing(validated.sanitizedHtml, appUrl, appName);
    const smtp = await resolveMarketingSmtpConfig(adminClient, smtpAccountId);
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const templateName = campaign?.template_name || templateNameFromBody;

    const requestedRecipientIds = Array.isArray(body.recipient_user_ids)
      ? body.recipient_user_ids.map((id) => String(id).trim()).filter(Boolean)
      : campaign?.recipient_user_ids ?? [];
    const requestedRecipientEmails = parseRecipientEmails(
      body.recipient_emails ?? campaign?.recipient_emails ?? [],
    );

    // Older "send to all" drafts stored recipient_count but empty ID arrays.
    // Recover by treating incomplete campaigns with no stored list as send-to-all.
    const campaignListsEmpty =
      Boolean(campaign) &&
      !(campaign?.recipient_user_ids?.length) &&
      !(campaign?.recipient_emails?.length);
    const sendToAll =
      Boolean(body.send_to_all) ||
      (campaignListsEmpty && requestedRecipientIds.length === 0 && requestedRecipientEmails.length === 0);

    const resolved = await resolveMarketingRecipients(adminClient, {
      sendToAll,
      recipientUserIds: requestedRecipientIds,
      recipientEmails: requestedRecipientEmails,
    });

    if (resolved.error || !resolved.data) {
      return jsonResponse({ error: resolved.error || 'No recipients selected' }, 400);
    }

    const { recipients: allRecipients, userIds: recipientUserIds, externalEmails: recipientExternalEmails } =
      resolved.data;

    if (allRecipients.length > MAX_RECIPIENTS) {
      return jsonResponse(
        { error: `Too many recipients (${allRecipients.length}). Maximum ${MAX_RECIPIENTS} per campaign.` },
        400,
      );
    }

    const existingByEmail = new Map<string, TrackingRow[]>();
    if (campaignId) {
      const existingRows = await loadTrackingForCampaign(adminClient, campaignId);
      for (const row of existingRows) {
        const email = normalizeEmail(row.recipient_email);
        const list = existingByEmail.get(email) ?? [];
        list.push(row);
        existingByEmail.set(email, list);
      }
    }

    let targetRecipients = allRecipients;
    if (campaignId && retryUnsent) {
      targetRecipients = allRecipients.filter((recipient) => {
        const best = pickBestTrackingRow(existingByEmail.get(normalizeEmail(recipient.email)) ?? []);
        return best?.send_status !== 'sent';
      });
    }

    const unsubscribeTokens = await loadUnsubscribeTokensForRecipients(adminClient, targetRecipients);

    let sentThisRun = 0;
    let failedThisRun = 0;
    let skippedAlreadySent = allRecipients.length - targetRecipients.length;
    const failures: string[] = [];
    const plainBase = htmlToPlainText(htmlTemplate);
    let incomplete = false;
    let processedSinceFlush = 0;

    for (const recipient of targetRecipients) {
      if (Date.now() - startedAt >= TIME_BUDGET_MS) {
        incomplete = true;
        break;
      }

      const emailAddress = normalizeEmail(recipient.email);
      const fullName = recipient.fullName;
      let trackingToken = legacyTrackingToken;

      if (campaignId) {
        const ensured = await ensureTrackingRow(adminClient, campaignId, recipient, existingByEmail);
        if (ensured.alreadySent) {
          skippedAlreadySent += 1;
          continue;
        }
        trackingToken = ensured.token;
      }

      const token = unsubscribeTokens.get(emailAddress);
      const publicUnsubscribeUrl = token ? buildPublicUnsubscribeUrl(appUrl, token) : `${appUrl}/support`;
      const oneClickUnsubscribeUrl = token && supabaseUrl
        ? buildOneClickUnsubscribeUrl(supabaseUrl, token)
        : publicUnsubscribeUrl;
      const personalizedHtml = personalizeHtml(htmlTemplate, fullName);
      let html = appendUnsubscribeToHtml(personalizedHtml, publicUnsubscribeUrl, appName, {
        isAccountHolder: !recipient.isExternal,
      });
      if (trackingToken) {
        html = applyEmailTracking(html, buildMarketingTrackUrl(supabaseUrl), trackingToken);
      }
      const text = appendUnsubscribeToText(personalizeHtml(plainBase, fullName), publicUnsubscribeUrl);
      const deliverabilityHeaders = buildDeliverabilityHeaders(appUrl, oneClickUnsubscribeUrl);

      try {
        await sendMail({
          to: emailAddress,
          subject,
          html,
          text,
          headers: deliverabilityHeaders,
        }, smtp);
        if (trackingToken) {
          await markMarketingSendResult(adminClient, trackingToken, { ok: true });
        }
        sentThisRun += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Send failed';
        if (trackingToken) {
          await markMarketingSendResult(adminClient, trackingToken, { ok: false, error: message });
        }
        failedThisRun += 1;
        failures.push(`${emailAddress}: ${message}`);
        console.error('[send-admin-html-campaign] failed for', emailAddress, message);
      }

      processedSinceFlush += 1;
      if (campaignId && processedSinceFlush >= COUNTER_FLUSH_EVERY) {
        await recountAndPersist(adminClient, campaignId, allRecipients.length);
        processedSinceFlush = 0;
      }

      if (SEND_DELAY_MS > 0) {
        await sleep(SEND_DELAY_MS);
      }
    }

    let totals = {
      sent: (campaign?.sent_count ?? 0) + sentThisRun,
      failed: (campaign?.failed_count ?? 0) + failedThisRun,
      tracked: 0,
    };

    if (campaignId) {
      totals = await recountAndPersist(adminClient, campaignId, allRecipients.length);
      incomplete = incomplete || totals.sent + totals.failed < allRecipients.length;
    }

    if (!skipHistory && !campaignId) {
      try {
        await adminClient.from('email_campaigns').insert({
          sent_by: userId,
          subject,
          html_body: htmlTemplate,
          template_name: templateName,
          recipient_count: allRecipients.length,
          sent_count: sentThisRun,
          failed_count: failedThisRun,
          recipient_user_ids: recipientUserIds,
          recipient_emails: recipientExternalEmails,
        });
      } catch (logError) {
        console.error('[send-admin-html-campaign] failed to save campaign history', logError);
      }

      try {
        await adminClient.from('activity_logs').insert({
          user_id: userId,
          action: 'email_html_campaign',
          entity: 'profiles',
          metadata: {
            subject,
            template_name: templateName,
            recipient_count: allRecipients.length,
            send_to_all: sendToAll,
            sent_count: sentThisRun,
            failed_count: failedThisRun,
          },
        });
      } catch (logError) {
        console.error('[send-admin-html-campaign] failed to save activity log', logError);
      }
    } else if (campaignId && !incomplete) {
      try {
        await adminClient.from('activity_logs').insert({
          user_id: userId,
          action: 'email_html_campaign',
          entity: 'profiles',
          metadata: {
            campaign_id: campaignId,
            subject,
            template_name: templateName,
            recipient_count: allRecipients.length,
            sent_count: totals.sent,
            failed_count: totals.failed,
            sent_this_run: sentThisRun,
            failed_this_run: failedThisRun,
          },
        });
      } catch (logError) {
        console.error('[send-admin-html-campaign] failed to save activity log', logError);
      }
    }

    return jsonResponse({
      ok: true,
      campaign_id: campaignId || null,
      recipient_count: allRecipients.length,
      sent_count: campaignId ? totals.sent : sentThisRun,
      failed_count: campaignId ? totals.failed : failedThisRun,
      sent_this_run: sentThisRun,
      failed_this_run: failedThisRun,
      skipped_already_sent: skippedAlreadySent,
      remaining_count: campaignId
        ? Math.max(0, allRecipients.length - totals.sent - totals.failed)
        : 0,
      incomplete,
      failures: failures.slice(0, 10),
      from: `${smtp.fromName} <${smtp.fromAddress}>`,
      smtp_account: smtp.label,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'HTML campaign send failed';
    console.error('[send-admin-html-campaign]', message);
    return jsonResponse({ error: message }, 500);
  }
});
