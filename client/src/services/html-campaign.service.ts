import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export interface HtmlCampaignPayload {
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
  retry_unsent?: boolean;
}

export interface HtmlCampaignResult {
  ok: boolean;
  campaign_id?: string | null;
  recipient_count: number;
  sent_count?: number;
  failed_count?: number;
  sent_this_run?: number;
  failed_this_run?: number;
  skipped_already_sent?: number;
  remaining_count?: number;
  incomplete?: boolean;
  failures?: string[];
  from?: string;
}

export interface EmailCampaignRecord {
  id: string;
  sent_by: string | null;
  subject: string;
  html_body: string;
  template_name: string | null;
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  recipient_user_ids?: string[];
  recipient_emails?: string[];
  created_at: string;
}

async function readFunctionErrorMessage(error: unknown, data: unknown) {
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    return String((data as { error: string }).error);
  }

  if (error instanceof FunctionsHttpError) {
    try {
      const payload = await error.context.json();
      if (payload && typeof payload === 'object' && 'error' in payload && payload.error) {
        return String(payload.error);
      }
    } catch {
      // Fall through.
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Failed to send HTML campaign';
}

async function syncCampaignCountsFromTracking(campaigns: EmailCampaignRecord[]): Promise<EmailCampaignRecord[]> {
  if (!campaigns.length) return campaigns;

  const ids = campaigns.map((campaign) => campaign.id);
  const { data, error } = await supabase
    .from('email_marketing_sends')
    .select('source_id, send_status')
    .eq('source_type', 'campaign')
    .in('source_id', ids);

  if (error) {
    if (error.message.includes('email_marketing_sends')) return campaigns;
    throw error;
  }

  const stats = new Map<string, { sent: number; failed: number }>();
  for (const row of data ?? []) {
    const key = String((row as { source_id: string }).source_id);
    const current = stats.get(key) ?? { sent: 0, failed: 0 };
    if ((row as { send_status: string }).send_status === 'sent') current.sent += 1;
    if ((row as { send_status: string }).send_status === 'failed') current.failed += 1;
    stats.set(key, current);
  }

  const updates: PromiseLike<unknown>[] = [];
  const enriched = campaigns.map((campaign) => {
    const tracked = stats.get(campaign.id);
    if (!tracked) return campaign;

    const sentCount = Math.max(campaign.sent_count ?? 0, tracked.sent);
    const failedCount = Math.max(campaign.failed_count ?? 0, tracked.failed);
    if (sentCount !== campaign.sent_count || failedCount !== campaign.failed_count) {
      updates.push(
        supabase
          .from('email_campaigns')
          .update({ sent_count: sentCount, failed_count: failedCount } as never)
          .eq('id', campaign.id),
      );
    }

    return {
      ...campaign,
      sent_count: sentCount,
      failed_count: failedCount,
    };
  });

  if (updates.length) {
    void Promise.allSettled(updates);
  }

  return enriched;
}

export const htmlCampaignService = {
  async send(payload: HtmlCampaignPayload): Promise<HtmlCampaignResult> {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session) {
      throw new Error('Your session expired. Log in again and retry.');
    }

    const { data, error } = await supabase.functions.invoke('send-admin-html-campaign', {
      body: payload,
    });

    if (error || !data?.ok) {
      throw new Error(await readFunctionErrorMessage(error, data));
    }

    return data as HtmlCampaignResult;
  },

  /**
   * Runs server-side send chunks until complete (or aborted).
   * One edge invoke per chunk — not one per recipient — to keep free-trial usage low.
   */
  async sendCampaignToCompletion(
    campaignId: string,
    options: {
      smtp_account_id?: string | null;
      send_to_all?: boolean;
      /** Override campaign list (e.g. retry remaining + new signups). */
      recipient_user_ids?: string[];
      recipient_emails?: string[];
      signal?: AbortSignal;
      onProgress?: (result: HtmlCampaignResult) => void;
    } = {},
  ): Promise<HtmlCampaignResult> {
    let lastResult: HtmlCampaignResult = {
      ok: true,
      campaign_id: campaignId,
      recipient_count: 0,
      sent_count: 0,
      failed_count: 0,
      incomplete: true,
    };

    // Safety cap: ~200 recipients / ~80 per chunk ⇒ a few continues is enough.
    for (let attempt = 0; attempt < 8; attempt += 1) {
      if (options.signal?.aborted) {
        break;
      }

      lastResult = await this.send({
        campaign_id: campaignId,
        skip_history: true,
        retry_unsent: true,
        send_to_all: options.send_to_all,
        recipient_user_ids: options.recipient_user_ids,
        recipient_emails: options.recipient_emails,
        smtp_account_id: options.smtp_account_id ?? null,
      });
      options.onProgress?.(lastResult);

      if (!lastResult.incomplete) {
        return lastResult;
      }
    }

    return lastResult;
  },

  async createCampaignDraft(input: {
    subject: string;
    html_body: string;
    template_name?: string | null;
    recipient_count: number;
    recipient_user_ids?: string[];
    recipient_emails?: string[];
  }): Promise<string> {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session?.user?.id) {
      throw new Error('Your session expired. Log in again and retry.');
    }

    const { data, error } = await supabase
      .from('email_campaigns')
      .insert({
        sent_by: sessionData.session.user.id,
        subject: input.subject,
        html_body: input.html_body,
        template_name: input.template_name ?? null,
        recipient_count: input.recipient_count,
        sent_count: 0,
        failed_count: 0,
        recipient_user_ids: input.recipient_user_ids ?? [],
        recipient_emails: input.recipient_emails ?? [],
      } as never)
      .select('id')
      .single();

    if (error) throw error;
    return (data as { id: string }).id;
  },

  async finalizeCampaign(campaignId: string, input: { sent_count: number; failed_count: number }): Promise<void> {
    const { error } = await supabase
      .from('email_campaigns')
      .update({
        sent_count: input.sent_count,
        failed_count: input.failed_count,
      } as never)
      .eq('id', campaignId);

    if (error) throw error;
  },

  async getCampaign(campaignId: string): Promise<EmailCampaignRecord | null> {
    const { data, error } = await supabase
      .from('email_campaigns')
      .select('*')
      .eq('id', campaignId)
      .maybeSingle();

    if (error) throw error;
    return (data as EmailCampaignRecord | null) ?? null;
  },

  async recordCampaign(input: {
    subject: string;
    html_body: string;
    template_name?: string | null;
    recipient_count: number;
    sent_count: number;
    failed_count: number;
    recipient_user_ids?: string[];
    recipient_emails?: string[];
  }): Promise<void> {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session?.user?.id) {
      throw new Error('Your session expired. Log in again and retry.');
    }

    const { error } = await supabase.from('email_campaigns').insert({
      sent_by: sessionData.session.user.id,
      subject: input.subject,
      html_body: input.html_body,
      template_name: input.template_name ?? null,
      recipient_count: input.recipient_count,
      sent_count: input.sent_count,
      failed_count: input.failed_count,
      recipient_user_ids: input.recipient_user_ids ?? [],
      recipient_emails: input.recipient_emails ?? [],
    } as never);

    if (error) throw error;
  },

  async getRecentCampaigns(limit = 8): Promise<EmailCampaignRecord[]> {
    const { data, error } = await supabase
      .from('email_campaigns')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      if (error.message.includes('email_campaigns')) {
        return [];
      }
      throw error;
    }

    return syncCampaignCountsFromTracking((data ?? []) as EmailCampaignRecord[]);
  },
};
