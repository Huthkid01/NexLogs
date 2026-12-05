/**
 * Normalize emails the same way as public.canonicalize_email in Postgres.
 * - All providers: strip +tag aliases (name+promo@…)
 * - Gmail only: remove dots and map googlemail.com → gmail.com
 *   (other providers treat dots as a different address)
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
