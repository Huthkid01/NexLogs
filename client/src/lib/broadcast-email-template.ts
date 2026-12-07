import { APP_NAME, APP_URL } from '@/constants';
import { getEmailLogoUrl } from '@/lib/email-branding';
import { buildProductMarketplaceUrl } from '@/lib/product-deep-link';

const FROM_ADDRESS = 'support@nexlogs.site';
const FROM_NAME = 'Nexlogs';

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

export interface BroadcastPreviewProduct {
  title: string;
  slug: string;
  price: number;
}

function emailLayout(options: {
  appName: string;
  appUrl: string;
  preheader: string;
  title: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  const { appName, appUrl, preheader, title, bodyHtml, ctaLabel, ctaUrl } = options;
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
                <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(appName)}" width="168" height="37" style="display:block;width:168px;max-width:100%;height:auto;border:0;" loading="eager" />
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
              You are receiving this email because you have an account with ${escapeHtml(appName)}.
              Questions?
              <a href="mailto:${FROM_ADDRESS}" style="color:#111827;text-decoration:underline;">${FROM_ADDRESS}</a>
              · © ${new Date().getFullYear()} ${escapeHtml(appName)}
              · <a href="${escapeHtml(appUrl)}" style="color:#111827;text-decoration:underline;">${escapeHtml(siteHost)}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildBroadcastEmailPreview(options: {
  subject: string;
  customMessage?: string;
  products: BroadcastPreviewProduct[];
  recipientName?: string;
}) {
  const appUrl = APP_URL.replace(/\/$/, '');
  const fullName = options.recipientName?.trim() || 'Customer';
  const subject = options.subject.trim() || `New products available on ${APP_NAME}`;

  const intro = options.customMessage?.trim()
    ? formatBroadcastMessageHtml(options.customMessage)
    : `<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#374151;">We just added new products to the marketplace. Browse the latest listings below.</p>`;

  const productsHtml = options.products.length
    ? `<ul style="margin:16px 0 0;padding-left:18px;">${options.products
      .map((product) => {
        const productUrl = buildProductMarketplaceUrl(appUrl, product.slug);
        return `<li style="margin:0 0 12px;font-size:15px;line-height:1.6;">
        <a href="${escapeHtml(productUrl)}" style="color:#111827;font-weight:700;text-decoration:none;">${escapeHtml(product.title)}</a>
      </li>`;
      })
      .join('')}</ul>`
    : '';

  const productNames = options.products.map((product) => product.title).slice(0, 3).join(', ');
  const preheader = productNames
    ? `New on ${APP_NAME}: ${productNames}`
    : options.customMessage?.trim().slice(0, 140)
      || subject
      || `A note from ${APP_NAME}`;
  const title = resolveBroadcastTitle({
    productCount: options.products.length,
    subject,
    appName: APP_NAME,
  });

  const html = emailLayout({
    appName: APP_NAME,
    appUrl,
    preheader,
    title,
    bodyHtml: `
      <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi ${escapeHtml(fullName)},</p>
      ${intro}
      ${productsHtml}
    `,
    ctaLabel: 'Browse marketplace',
    ctaUrl: `${appUrl}/marketplace`,
  });

  return {
    subject,
    preheader,
    fromLabel: `${FROM_NAME} <${FROM_ADDRESS}>`,
    html,
  };
}
