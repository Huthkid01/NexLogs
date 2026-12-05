const LOGO_FILE = 'images/nexlogs-logo.png';
const LOGO_SVG_FILE = 'images/nexlogs-logo.svg';
const CHRISTMAS_LOGO_FILE = 'images/nexlogs-logo-christmas.png';
const ICON_FILE = 'images/nexlogs-icon.svg';

/** December only — Christmas logo; Jan–Nov uses the normal logo. */
export function isChristmasLogoSeason(now: Date = new Date()) {
  return now.getMonth() === 11;
}

export function getSeasonalEmailLogoPath(now: Date = new Date()) {
  return isChristmasLogoSeason(now) ? CHRISTMAS_LOGO_FILE : LOGO_FILE;
}

export function getEmailLogoUrl(appUrl: string, now: Date = new Date()) {
  return `${appUrl.replace(/\/$/, '')}/${getSeasonalEmailLogoPath(now)}`;
}

export function getEmailIconUrl(appUrl: string) {
  return `${appUrl.replace(/\/$/, '')}/${ICON_FILE}`;
}

export function buildEmailLogoHeader(
  appUrl: string,
  appName: string,
  options?: { width?: number; background?: string; padding?: string; linkUrl?: string; now?: Date },
) {
  const base = appUrl.replace(/\/$/, '');
  const logoUrl = getEmailLogoUrl(base, options?.now);
  const width = options?.width ?? 168;
  const background = options?.background ?? '#ffffff';
  const padding = options?.padding ?? '28px 32px 20px';
  const linkUrl = options?.linkUrl ?? base;

  return `<tr>
    <td align="center" style="padding:${padding};background:${background};">
      <a href="${linkUrl}" style="text-decoration:none;">
        <img src="${logoUrl}" alt="${appName}" width="${width}" style="display:block;width:${width}px;max-width:100%;height:auto;border:0;margin:0 auto;" />
      </a>
    </td>
  </tr>`;
}

export function buildEmailHeroRow(title: string) {
  return `<tr>
    <td style="background:#f26522;padding:24px 32px;text-align:center;">
      <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#ffffff;">${title}</h1>
    </td>
  </tr>`;
}

export function htmlContainsEmailLogo(html: string) {
  return (
    html.includes(LOGO_FILE) ||
    html.includes(LOGO_SVG_FILE) ||
    html.includes(CHRISTMAS_LOGO_FILE) ||
    html.includes(ICON_FILE) ||
    html.includes('nexlogs-logo')
  );
}

/** Prepends centered seasonal logo when custom HTML does not already include it. */
export function prependEmailLogoIfMissing(
  html: string,
  appUrl: string,
  appName: string,
  now: Date = new Date(),
) {
  if (htmlContainsEmailLogo(html)) return html;

  const logoBlock = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
  ${buildEmailLogoHeader(appUrl, appName, { now, background: '#ffffff', padding: '24px 16px 8px' })}
</table>`;

  if (html.includes('<body')) {
    return html.replace(/<body([^>]*)>/i, `<body$1>${logoBlock}`);
  }

  return `${logoBlock}${html}`;
}
