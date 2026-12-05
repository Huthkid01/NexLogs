import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Mail, Users, X } from 'lucide-react';
import { EmailSendRecipientsPanel } from '@/components/admin/EmailSendRecipientsPanel';
import type { BroadcastContact } from '@/components/admin/BroadcastRecipientPicker';
import { useTheme } from '@/hooks/useTheme';
import { adminIconButtonClass, adminModalOverlayClass } from '@/lib/admin-theme';
import { prepareEmailPreviewHtml } from '@/lib/email-branding';
import { marketingTrackingService } from '@/services';
import { cn } from '@/lib/utils';

interface HtmlCampaignPreviewModalProps {
  open: boolean;
  onClose: () => void;
  campaignId?: string;
  subject: string;
  htmlBody: string;
  description?: string;
  recipientUserIds?: string[];
  recipientEmails?: string[];
  recipientCount?: number;
  contacts?: BroadcastContact[];
  failedCount?: number;
  onSelectMissingRecipients?: (ids: string[]) => void;
  onRetryRemaining?: () => void;
  retrying?: boolean;
}

export function HtmlCampaignPreviewModal({
  open,
  onClose,
  campaignId,
  subject,
  htmlBody,
  description,
  recipientUserIds = [],
  recipientEmails = [],
  recipientCount = 0,
  contacts = [],
  failedCount = 0,
  onSelectMissingRecipients,
  onRetryRemaining,
  retrying = false,
}: HtmlCampaignPreviewModalProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [tab, setTab] = useState<'preview' | 'recipients'>('preview');
  const previewHtml = useMemo(() => prepareEmailPreviewHtml(htmlBody), [htmlBody]);

  const { data: deliverySends = [] } = useQuery({
    queryKey: ['email-campaign-delivery', campaignId],
    queryFn: () => marketingTrackingService.getSendsForBatch('campaign', campaignId!),
    enabled: open && Boolean(campaignId),
    staleTime: 10_000,
  });

  useEffect(() => {
    if (!open) setTab('preview');
  }, [open]);

  if (!open) return null;

  return (
    <div className={adminModalOverlayClass(isDark)}>
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label="Close preview" />

      <div
        className={cn(
          'relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl',
          isDark ? 'border-[#1f2e46] bg-[#081324] text-slate-100' : 'border-slate-200 bg-white text-slate-900',
        )}
      >
        <div className="flex items-center justify-between border-b px-5 py-4 dark:border-[#18263b]">
          <div>
            <h2 className="text-lg font-semibold">HTML campaign</h2>
            <p className="text-sm font-medium">{subject}</p>
            {description && <p className="text-sm text-slate-500">{description}</p>}
          </div>
          <button type="button" onClick={onClose} className={adminIconButtonClass(isDark)} aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1 border-b px-5 py-2 dark:border-[#18263b]">
          <button
            type="button"
            onClick={() => setTab('preview')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              tab === 'preview'
                ? 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300'
                : 'text-muted-foreground hover:bg-muted/60',
            )}
          >
            <Mail className="h-4 w-4" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => setTab('recipients')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              tab === 'recipients'
                ? 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300'
                : 'text-muted-foreground hover:bg-muted/60',
            )}
          >
            <Users className="h-4 w-4" />
            Recipients
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {tab === 'preview' ? (
            <iframe
              title="HTML campaign body"
              srcDoc={previewHtml}
              className="h-[min(70vh,620px)] w-full rounded-xl border border-slate-200 bg-[#f4f6f8] dark:border-[#22324a]"
              sandbox=""
            />
          ) : (
            <EmailSendRecipientsPanel
              recipientUserIds={recipientUserIds}
              recipientEmails={recipientEmails}
              recipientCount={recipientCount}
              contacts={contacts}
              failedCount={failedCount}
              deliverySends={deliverySends}
              onSelectMissing={onSelectMissingRecipients}
              onRetryRemaining={onRetryRemaining}
              retrying={retrying}
              isDark={isDark}
            />
          )}
        </div>
      </div>
    </div>
  );
}
