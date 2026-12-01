/** Full wordmark used in the site header during December. */
export const NEXLOGS_LOGO_CHRISTMAS_SRC = '/images/nexlogs-logo-christmas.png';

/** December only — original logo for the rest of the year. */
export function isChristmasLogoSeason(now: Date = new Date()) {
  return now.getMonth() === 11;
}
