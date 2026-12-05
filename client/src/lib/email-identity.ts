/**
 * Normalize emails the same way as public.canonicalize_email in Postgres.
 * Gmail: strip +tags, remove dots, map googlemail.com → gmail.com.
 */
export function canonicalizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const at = normalized.indexOf('@');
  if (at < 1) return normalized;

  let localPart = normalized.slice(0, at);
  let domain = normalized.slice(at + 1);

  const plus = localPart.indexOf('+');
  if (plus >= 0) {
    localPart = localPart.slice(0, plus);
  }

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    localPart = localPart.replace(/\./g, '');
    domain = 'gmail.com';
  }

  if (!localPart || !domain) return normalized;
  return `${localPart}@${domain}`;
}
