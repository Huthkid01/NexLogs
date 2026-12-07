/** Email / PNG Christmas wordmark (transparent). */
export const NEXLOGS_LOGO_CHRISTMAS_SRC = '/images/nexlogs-logo-christmas.png';

/** Site December logos (SVG — no white box / fringe). */
export const NEXLOGS_LOGO_CHRISTMAS_SITE_SRC = '/images/nexlogs-logo-christmas.svg';
export const NEXLOGS_LOGO_CHRISTMAS_SITE_DARK_SRC = '/images/nexlogs-logo-christmas-dark.svg';

/** @deprecated Use NEXLOGS_LOGO_CHRISTMAS_SITE_DARK_SRC */
export const NEXLOGS_LOGO_CHRISTMAS_DARK_SRC = NEXLOGS_LOGO_CHRISTMAS_SITE_DARK_SRC;

/** December only — original logo for the rest of the year. */
export function isChristmasLogoSeason(now: Date = new Date()) {
  return now.getMonth() === 11;
}
