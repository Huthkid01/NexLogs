import { useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw, Search, UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { BroadcastContact } from '@/components/admin/BroadcastRecipientPicker';
import type { EmailMarketingSend } from '@/services/marketing-tracking.service';
import { cn } from '@/lib/utils';

interface EmailSendRecipientsPanelProps {
  recipientUserIds: string[];
  recipientEmails?: string[];
  contacts: BroadcastContact[];
  /** Campaign/broadcast intended size — used when the stored ID list is empty. */
  recipientCount?: number;
  failedCount?: number;
  deliverySends?: EmailMarketingSend[];
  onSelectMissing?: (ids: string[]) => void;
  onRetryRemaining?: () => void;
  retrying?: boolean;
  isDark?: boolean;
}

type DeliveryStatus = 'sent' | 'failed' | 'pending' | 'queued';

interface RecipientRow {
  id: string;
  email: string;
  fullName: string;
  status: DeliveryStatus;
  error?: string | null;
}

function statusLabel(status: DeliveryStatus) {
  if (status === 'sent') return 'Delivered';
  if (status === 'failed') return 'Failed';
  if (status === 'pending') return 'Pending';
  return 'Not sent yet';
}

function statusClass(status: DeliveryStatus, isDark: boolean) {
  if (status === 'sent') {
    return isDark ? 'text-emerald-300' : 'text-emerald-700';
  }
  if (status === 'failed') {
    return isDark ? 'text-red-300' : 'text-red-600';
  }
  if (status === 'pending') {
    return isDark ? 'text-amber-300' : 'text-amber-700';
  }
  return isDark ? 'text-slate-400' : 'text-slate-500';
}

export function EmailSendRecipientsPanel({
  recipientUserIds,
  recipientEmails = [],
  contacts,
  recipientCount = 0,
  failedCount = 0,
  deliverySends = [],
  onSelectMissing,
  onRetryRemaining,
  retrying = false,
  isDark = false,
}: EmailSendRecipientsPanelProps) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'delivered' | 'remaining' | 'missing'>('delivered');

  const recipientSet = useMemo(() => new Set(recipientUserIds), [recipientUserIds]);
  const contactById = useMemo(() => new Map(contacts.map((contact) => [contact.id, contact])), [contacts]);
  const contactByEmail = useMemo(
    () => new Map(contacts.map((contact) => [contact.email.trim().toLowerCase(), contact])),
    [contacts],
  );

  const deliveryByEmail = useMemo(() => {
    const map = new Map<string, EmailMarketingSend>();
    for (const send of deliverySends) {
      const email = send.recipient_email.trim().toLowerCase();
      const existing = map.get(email);
      if (!existing) {
        map.set(email, send);
        continue;
      }
      // Prefer delivered, then failed, then newest pending.
      if (existing.send_status === 'sent') continue;
      if (send.send_status === 'sent') {
        map.set(email, send);
        continue;
      }
      if (existing.send_status !== 'failed' && send.send_status === 'failed') {
        map.set(email, send);
      }
    }
    return map;
  }, [deliverySends]);

  const hasDeliveryTracking = deliverySends.length > 0;
  const listsEmpty = recipientUserIds.length === 0 && recipientEmails.length === 0;

  const intendedRecipients = useMemo<RecipientRow[]>(() => {
    // Without per-recipient tracking (older/product broadcasts), treat the recorded list as delivered.
    const fallbackStatus: DeliveryStatus = hasDeliveryTracking ? 'queued' : 'sent';

    const fromUsers = recipientUserIds.map((id) => {
      const contact = contactById.get(id);
      const email = (contact?.email || '').trim().toLowerCase();
      const tracked = email ? deliveryByEmail.get(email) : undefined;
      // Match tracking by user id when email isn't in the contact list yet.
      const trackedByUser =
        !tracked && id
          ? deliverySends.find((send) => send.recipient_user_id === id)
          : undefined;
      const resolved = tracked ?? trackedByUser;
      return {
        id,
        email: contact?.email || resolved?.recipient_email || email || id,
        fullName: contact?.fullName || (resolved?.recipient_email || email).split('@')[0] || 'Contact',
        status: (resolved?.send_status as DeliveryStatus | undefined) ?? fallbackStatus,
        error: resolved?.send_error,
      };
    });

    const fromExternal = recipientEmails.map((email) => {
      const normalized = email.trim().toLowerCase();
      const contact = contactByEmail.get(normalized);
      const tracked = deliveryByEmail.get(normalized);
      return {
        id: `external:${normalized}`,
        email: normalized,
        fullName: contact?.fullName || normalized.split('@')[0],
        status: (tracked?.send_status as DeliveryStatus | undefined) ?? fallbackStatus,
        error: tracked?.send_error,
      };
    });

    // Include tracked rows that somehow aren't in the intended lists.
    const known = new Set(
      [...fromUsers, ...fromExternal].map((row) => row.email.trim().toLowerCase()),
    );
    const extras: RecipientRow[] = [];
    for (const [email, tracked] of deliveryByEmail) {
      if (known.has(email)) continue;
      const contact = contactByEmail.get(email);
      extras.push({
        id: tracked.recipient_user_id || `tracked:${email}`,
        email,
        fullName: contact?.fullName || email.split('@')[0],
        status: tracked.send_status,
        error: tracked.send_error,
      });
    }

    // Recover older "send to all" drafts: empty ID list but incomplete delivery.
    if (listsEmpty && hasDeliveryTracking) {
      const deliveredEmails = new Set(
        [...deliveryByEmail.entries()]
          .filter(([, row]) => row.send_status === 'sent')
          .map(([email]) => email),
      );
      for (const contact of contacts) {
        const email = contact.email.trim().toLowerCase();
        if (!email || deliveredEmails.has(email) || known.has(email)) continue;
        const tracked = deliveryByEmail.get(email);
        extras.push({
          id: contact.id,
          email,
          fullName: contact.fullName,
          status: (tracked?.send_status as DeliveryStatus | undefined) ?? 'queued',
          error: tracked?.send_error,
        });
        known.add(email);
      }
    }

    return [...fromUsers, ...fromExternal, ...extras];
  }, [
    recipientUserIds,
    recipientEmails,
    contactById,
    contactByEmail,
    deliveryByEmail,
    deliverySends,
    hasDeliveryTracking,
    listsEmpty,
    contacts,
  ]);

  const deliveredContacts = useMemo(
    () => intendedRecipients.filter((row) => row.status === 'sent'),
    [intendedRecipients],
  );

  const remainingContacts = useMemo(
    () => intendedRecipients.filter((row) => row.status !== 'sent'),
    [intendedRecipients],
  );

  const missingContacts = useMemo(() => {
    if (listsEmpty) {
      // Send-to-all with no stored IDs: "new" = contacts with no delivery row yet.
      return contacts.filter((contact) => {
        const email = contact.email.trim().toLowerCase();
        return Boolean(email) && !deliveryByEmail.has(email);
      });
    }
    return contacts.filter((contact) => !recipientSet.has(contact.id));
  }, [contacts, recipientSet, listsEmpty, deliveryByEmail]);

  const activeList = view === 'delivered' ? deliveredContacts : view === 'remaining' ? remainingContacts : missingContacts;

  const filteredList = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return activeList;
    return activeList.filter((contact) => {
      const email = 'email' in contact ? contact.email : '';
      const fullName = 'fullName' in contact ? contact.fullName : '';
      return email.toLowerCase().includes(normalized) || fullName.toLowerCase().includes(normalized);
    });
  }, [activeList, query]);

  const hasRecipientLog = recipientUserIds.length > 0 || recipientEmails.length > 0 || deliverySends.length > 0;
  const deliveredCount = deliveredContacts.length;
  const remainingFromList = remainingContacts.length;
  const remainingFromCount = Math.max(0, recipientCount - deliveredCount);
  const remainingCount = Math.max(remainingFromList, remainingFromCount);
  const showRetry = Boolean(onRetryRemaining) && remainingCount > 0;
  const reportedFailures = Math.max(
    failedCount,
    remainingContacts.filter((row) => row.status === 'failed').length,
  );

  return (
    <div className="flex h-full min-h-[320px] flex-col gap-4">
      {!hasRecipientLog ? (
        <p className="rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground">
          Recipient list was not recorded for this send. Future sends will show who received the email
          so you can follow up with new signups.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setView('delivered')}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                view === 'delivered'
                  ? 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              <Users className="h-4 w-4" />
              Delivered ({deliveredContacts.length})
            </button>
            <button
              type="button"
              onClick={() => setView('remaining')}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                view === 'remaining'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              <AlertTriangle className="h-4 w-4" />
              Remaining ({remainingFromList || remainingCount})
            </button>
            <button
              type="button"
              onClick={() => setView('missing')}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                view === 'missing'
                  ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              <UserPlus className="h-4 w-4" />
              New contacts ({missingContacts.length})
            </button>
            {reportedFailures > 0 && (
              <span className="text-xs text-amber-600 dark:text-amber-400">
                {reportedFailures} delivery failure{reportedFailures === 1 ? '' : 's'} reported
              </span>
            )}
          </div>

          {listsEmpty && hasDeliveryTracking ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-[#22324a] dark:bg-[#0b1728] dark:text-slate-300">
              This campaign was started as “send to all” without saving the recipient ID list. Remaining
              includes undelivered rows and people who signed up after — Retry emails only those contacts.
            </p>
          ) : null}

          {showRetry && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-900/50 dark:bg-amber-950/30">
              <p className="text-sm text-amber-900 dark:text-amber-200">
                {remainingCount} contact{remainingCount === 1 ? '' : 's'} still need delivery (network drop,
                pending, failed, or signed up after this send). Retry emails only those people — already
                delivered contacts are skipped.
              </p>
              <Button
                type="button"
                size="sm"
                className="shrink-0 bg-[#f26522] text-white hover:bg-[#d94e0f]"
                disabled={retrying}
                onClick={onRetryRemaining}
              >
                <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', retrying && 'animate-spin')} />
                {retrying ? 'Retrying…' : `Retry ${remainingCount}`}
              </Button>
            </div>
          )}

          {view === 'remaining' && remainingCount === 0 && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
              Everyone on this campaign list was delivered.
            </p>
          )}

          {view === 'missing' && missingContacts.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 dark:border-sky-900/50 dark:bg-sky-950/30">
              <p className="text-sm text-sky-900 dark:text-sky-200">
                {listsEmpty
                  ? 'These users signed up after this send (or were never attempted). Use Retry above to email them with this same campaign.'
                  : 'These users signed up after your last send or were not included. Retry includes them, or add them to the composer.'}
              </p>
              {onSelectMissing ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="shrink-0 border-sky-300 bg-white hover:bg-sky-100 dark:border-sky-800 dark:bg-transparent"
                  onClick={() => onSelectMissing(missingContacts.map((contact) => contact.id))}
                >
                  Add {missingContacts.length} to To field
                </Button>
              ) : null}
            </div>
          )}

          {view === 'missing' && missingContacts.length === 0 && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
              Every current contact was included in this campaign list.
            </p>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or email"
              className={cn(
                'w-full rounded-lg border py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary/30',
                isDark
                  ? 'border-[#22324a] bg-[#0b1728] text-slate-100 placeholder:text-slate-500'
                  : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400',
              )}
            />
          </div>

          <div
            className={cn(
              'min-h-0 flex-1 overflow-y-auto rounded-xl border',
              isDark ? 'border-[#22324a] bg-[#0b1728]' : 'border-slate-200 bg-slate-50',
            )}
          >
            {filteredList.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">No matches.</p>
            ) : (
              <ul className="divide-y dark:divide-[#22324a]">
                {filteredList.map((contact) => {
                  const status =
                    'status' in contact && typeof contact.status === 'string'
                      ? (contact.status as DeliveryStatus)
                      : undefined;
                  const errorMessage =
                    'error' in contact && typeof contact.error === 'string' ? contact.error : null;
                  return (
                    <li
                      key={contact.id}
                      className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <span className="font-medium">{contact.fullName}</span>
                        <p className="text-sm text-muted-foreground">{contact.email}</p>
                        {errorMessage ? (
                          <p className="mt-0.5 text-xs text-red-500">{errorMessage}</p>
                        ) : null}
                      </div>
                      {status ? (
                        <span className={cn('shrink-0 text-xs font-medium', statusClass(status, isDark))}>
                          {statusLabel(status)}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
