/** Christmas wordmark PNG (transparent) — light surfaces / emails. */
export const NEXLOGS_LOGO_CHRISTMAS_SRC = '/images/nexlogs-logo-christmas.png';

/** Christmas wordmark PNG (transparent) — dark site/admin surfaces. */
export const NEXLOGS_LOGO_CHRISTMAS_DARK_SRC = '/images/nexlogs-logo-christmas-dark.png';

/** December only — original logo for the rest of the year. */
export function isChristmasLogoSeason(now: Date = new Date()) {
  return now.getMonth() === 11;
}
