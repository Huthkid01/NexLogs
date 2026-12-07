import { APP_NAME, APP_URL } from '@/constants';
import {
  isChristmasLogoSeason,
  NEXLOGS_LOGO_CHRISTMAS_SRC,
} from '@/lib/seasonal-logo';

/** PNG for email clients (SVG often blocked). Dec uses Christmas PNG. */
export const EMAIL_LOGO_PATH = '/images/nexlogs-logo.png';
export const EMAIL_LOGO_SVG_PATH = '/images/nexlogs-logo.svg';
export const EMAIL_ICON_PATH = '/images/nexlogs-icon.svg';

const PUBLIC_SITE_ORIGIN = 'https://www.nexlogs.site';

/** Prefer the live site for email assets — never localhost or the old .store domain. */
export function getEmailAssetOrigin(appUrl = APP_URL) {
  const raw = (appUrl || PUBLIC_SITE_ORIGIN).replace(/\/$/, '');
  if (/localhost|127\.0\.0\.1/i.test(raw)) return PUBLIC_SITE_ORIGIN;
  return raw.replace(/nexlogs\.store/gi, 'nexlogs.site');
}

export function getSeasonalEmailLogoPath(now: Date = new Date()) {
  return isChristmasLogoSeason(now) ? NEXLOGS_LOGO_CHRISTMAS_SRC : EMAIL_LOGO_PATH;
}

export function getEmailLogoUrl(appUrl = APP_URL.replace(/\/$/, ''), now: Date = new Date()) {
  return `${getEmailAssetOrigin(appUrl)}${getSeasonalEmailLogoPath(now)}`;
}

export function getEmailIconUrl(appUrl = APP_URL.replace(/\/$/, '')) {
  return `${getEmailAssetOrigin(appUrl)}${EMAIL_ICON_PATH}`;
}

/**
 * Make logo images load instantly in admin srcDoc previews by pointing them
 * at the current origin (already cached with the admin page).
 */
export function prepareEmailPreviewHtml(html: string, previewOrigin?: string) {
  if (!html || typeof window === 'undefined' && !previewOrigin) return html;
  const origin = (previewOrigin || (typeof window !== 'undefined' ? window.location.origin : PUBLIC_SITE_ORIGIN)).replace(
    /\/$/,
    '',
  );
  return html.replace(
    /https?:\/\/[^"'>\s]+(\/images\/nexlogs-logo[^"'>\s]*)/gi,
    `${origin}$1`,
  );
}

/** Centered logo row for email templates (Hostinger-style header). */
export function buildEmailLogoHeader(
  appUrl: string,
  appName: string = APP_NAME,
  options?: { width?: number; background?: string; padding?: string; linkUrl?: string; now?: Date },
) {
  const base = appUrl.replace(/\/$/, '');
  const logoUrl = getEmailLogoUrl(base, options?.now);
  const width = options?.width ?? 168;
  // Transparent so dark-mode inboxes don't show a white logo plate.
  const background = options?.background ?? 'transparent';
  const padding = options?.padding ?? '28px 32px 20px';
  const linkUrl = options?.linkUrl ?? base;

  return `<tr>
    <td align="center" style="padding:${padding};background:${background};">
      <a href="${linkUrl}" style="text-decoration:none;">
        <img src="${logoUrl}" alt="${appName}" width="${width}" height="${Math.round(width * 0.22)}" style="display:block;width:${width}px;max-width:100%;height:auto;border:0;margin:0 auto;background:transparent;" loading="eager" />
      </a>
    </td>
  </tr>`;
}

/** Orange hero row below the logo. */
export function buildEmailHeroRow(title: string) {
  return `<tr>
    <td style="background:#f26522;padding:24px 32px;text-align:center;">
      <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#ffffff;">${title}</h1>
    </td>
  </tr>`;
}

export function htmlContainsEmailLogo(html: string) {
  return (
    html.includes(EMAIL_LOGO_PATH) ||
    html.includes(EMAIL_LOGO_SVG_PATH) ||
    html.includes(EMAIL_ICON_PATH) ||
    html.includes(NEXLOGS_LOGO_CHRISTMAS_SRC) ||
    html.includes('nexlogs-logo')
  );
}

export function prependEmailLogoIfMissing(html: string, appUrl: string, appName: string = APP_NAME) {
  if (htmlContainsEmailLogo(html)) return html;

  const logoBlock = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:transparent;">
  ${buildEmailLogoHeader(appUrl, appName, { background: 'transparent' })}
</table>`;

  if (html.includes('<body')) {
    return html.replace(/<body([^>]*)>/i, `<body$1>${logoBlock}`);
  }

  return `${logoBlock}${html}`;
}
