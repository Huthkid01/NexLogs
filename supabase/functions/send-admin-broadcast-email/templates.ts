import { getEmailLogoUrl } from '../_shared/email-branding.ts';
import { buildProductMarketplaceUrl } from './product-links.ts';

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** Escape first, then turn newlines into real HTML breaks (never escape the <br/> tags). */
function formatBroadcastMessageHtml(message: string) {
  const paragraphs = message
    .trim()
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (!paragraphs.length) return '';

  return paragraphs
    .map((paragraph) => {
      const html = escapeHtml(paragraph).replace(/\n/g, '<br/>');
      return `<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#374151;">${html}</p>`;
    })
    .join('');
}

function resolveBroadcastTitle(options: {
  productCount: number;
  subject: string;
  appName: string;
}) {
  if (options.productCount > 0) return 'New products available';
  const escapedName = options.appName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const cleaned = options.subject
    .replace(new RegExp(`\\s+from\\s+${escapedName}\\s*$`, 'i'), '')
    .trim();
  return cleaned || 'A note for you';
}

function emailLayout(options: {
  appName: string;
  appUrl: string;
  preheader: string;
  title: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  unsubscribeUrl?: string;
  isAccountHolder?: boolean;
}) {
  const { appName, appUrl, preheader, title, bodyHtml, ctaLabel, ctaUrl, unsubscribeUrl, isAccountHolder = true } =
    options;
  const siteHost = appUrl.replace(/^https?:\/\//, '');
  const logoUrl = getEmailLogoUrl(appUrl);
  const ctaBlock =
    ctaLabel && ctaUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;">
  <tr>
    <td style="border-radius:6px;background:#f26522;">
      <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;line-height:1.2;color:#ffffff;text-decoration:none;">
        ${escapeHtml(ctaLabel)}
      </a>
    </td>
  </tr>
</table>
<p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">
  Or visit <a href="${escapeHtml(ctaUrl)}" style="color:#f26522;text-decoration:underline;">${escapeHtml(siteHost)}</a>
</p>`
      : '';

  const unsubscribeBlock = unsubscribeUrl
    ? `<br/><br/>
      ${
        isAccountHolder
          ? `You received this because you have an account on ${escapeHtml(appName)}.`
          : `You received this marketing email from ${escapeHtml(appName)}.`
      }
      <br/>
      <a href="${escapeHtml(unsubscribeUrl)}" style="color:#6b7280;text-decoration:underline;">Unsubscribe from promotional emails</a>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#111827;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;">
    <tr>
      <td align="center" style="padding:28px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e7eb;">
          <tr>
            <td style="height:4px;line-height:4px;font-size:0;background:#f26522;">&nbsp;</td>
          </tr>
          <tr>
            <td align="center" style="padding:28px 28px 12px;background:transparent;">
              <a href="${escapeHtml(appUrl)}" style="text-decoration:none;">
                <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(appName)}" width="168" style="display:block;width:168px;max-width:100%;height:auto;border:0;" />
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 28px 0;">
              <h1 style="margin:0;font-size:22px;line-height:1.35;font-weight:700;color:#111827;">${escapeHtml(title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 28px;font-size:15px;line-height:1.8;color:#374151;">
              ${bodyHtml}
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.6;color:#6b7280;">
              Questions?
              <a href="mailto:support@nexlogs.site" style="color:#111827;text-decoration:underline;">support@nexlogs.site</a>
              · © ${new Date().getFullYear()} ${escapeHtml(appName)}
              · <a href="${escapeHtml(appUrl)}" style="color:#111827;text-decoration:underline;">${escapeHtml(siteHost)}</a>
              ${unsubscribeBlock}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface BroadcastProduct {
  title: string;
  slug: string;
  price: number;
}

export function buildNewProductsBroadcastEmail(options: {
  appName: string;
  appUrl: string;
  fullName: string;
  subject: string;
  customMessage?: string;
  products: BroadcastProduct[];
  unsubscribeUrl?: string;
  isAccountHolder?: boolean;
}) {
  const intro = options.customMessage?.trim()
    ? formatBroadcastMessageHtml(options.customMessage)
    : `<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#374151;">We just added new products to the marketplace. Browse the latest listings below.</p>`;

  const productsHtml = options.products.length
    ? `<ul style="margin:16px 0 0;padding-left:18px;">${options.products
      .map((product) => {
        const productUrl = buildProductMarketplaceUrl(options.appUrl, product.slug);
        return `<li style="margin:0 0 12px;font-size:15px;line-height:1.6;">
        <a href="${escapeHtml(productUrl)}" style="color:#111827;font-weight:700;text-decoration:none;">${escapeHtml(product.title)}</a>
      </li>`;
      })
      .join('')}</ul>`
    : '';

  const productNames = options.products.map((product) => product.title).slice(0, 3).join(', ');
  const preheader = productNames
    ? `New on ${options.appName}: ${productNames}`
    : options.customMessage?.trim().slice(0, 140)
      || options.subject
      || `A note from ${options.appName}`;
  const title = resolveBroadcastTitle({
    productCount: options.products.length,
    subject: options.subject,
    appName: options.appName,
  });

  const html = emailLayout({
    appName: options.appName,
    appUrl: options.appUrl.replace(/\/$/, ''),
    preheader,
    title,
    bodyHtml: `
      <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi ${escapeHtml(options.fullName || 'there')},</p>
      ${intro}
      ${productsHtml}
    `,
    ctaLabel: 'Browse marketplace',
    ctaUrl: `${options.appUrl.replace(/\/$/, '')}/marketplace`,
    unsubscribeUrl: options.unsubscribeUrl,
    isAccountHolder: options.isAccountHolder,
  });

  const textUnsubscribe = options.unsubscribeUrl
    ? `\n\nUnsubscribe from promotional emails: ${options.unsubscribeUrl}`
    : '';

  const textLines = options.products
    .map((product) => {
      const productUrl = buildProductMarketplaceUrl(options.appUrl, product.slug);
      return `- ${product.title}: ${productUrl}`;
    })
    .join('\n');

  const messageBody = options.customMessage?.trim() || (options.products.length
    ? 'New products are available on our marketplace.'
    : `A note from ${options.appName}.`);

  return {
    subject: options.subject,
    html,
    text: `Hi ${options.fullName || 'there'},\n\n${messageBody}${textLines ? `\n\n${textLines}` : ''}\n\n${options.appUrl}/marketplace${textUnsubscribe}`,
  };
}
