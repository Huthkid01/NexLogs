import { APP_NAME, APP_URL } from '@/constants';
import { COMMUNITY_LINKS } from '@/lib/community-promo';
import { getEmailLogoUrl } from '@/lib/email-branding';

export type HtmlCampaignTemplateCategory = 'general' | 'marketing' | 'account';

export interface HtmlCampaignTemplate {
  id: string;
  name: string;
  category: HtmlCampaignTemplateCategory;
  description?: string;
  defaultSubject?: string;
  html: string;
}

export const HTML_CAMPAIGN_TEMPLATE_CATEGORIES: {
  id: HtmlCampaignTemplateCategory;
  label: string;
}[] = [
  { id: 'marketing', label: 'Inbox campaigns' },
  { id: 'account', label: 'Account emails' },
  { id: 'general', label: 'General' },
];

const appUrl = APP_URL.replace(/\/$/, '');
const siteHost = appUrl.replace(/^https?:\/\//, '');
const telegramSupportUrl = 'https://telegram.me/nexlogs';
const whatsappCommunityUrl = COMMUNITY_LINKS.whatsapp;
const tiktokUrl = COMMUNITY_LINKS.tiktok;
const instagramUrl = COMMUNITY_LINKS.instagram;

/** Professional Nexlogs company letter — seasonal logo, card, orange accent + CTA. */
function buildCompanyLetterHtml(options: {
  title: string;
  preheader: string;
  eyebrow?: string;
  bodyHtml: string;
  linkUrl?: string;
  linkLabel?: string;
  /** Override date for seasonal logo (Dec = Christmas, Jan–Nov = normal). */
  now?: Date;
}) {
  const logoUrl = getEmailLogoUrl(appUrl, options.now);
  const eyebrow = options.eyebrow
    ? `<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#6b7280;">${options.eyebrow}</p>`
    : '';
  const cta =
    options.linkUrl && options.linkLabel
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;">
  <tr>
    <td style="border-radius:6px;background:#f26522;">
      <a href="${options.linkUrl}" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;line-height:1.2;color:#ffffff;text-decoration:none;">
        ${options.linkLabel}
      </a>
    </td>
  </tr>
</table>
<p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">
  Or visit <a href="${options.linkUrl}" style="color:#f26522;text-decoration:underline;">${siteHost}</a>
</p>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${options.title}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#111827;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${options.preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;">
    <tr>
      <td align="center" style="padding:28px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e7eb;">
          <tr>
            <td style="height:4px;line-height:4px;font-size:0;background:#f26522;">&nbsp;</td>
          </tr>
          <tr>
            <td align="center" style="padding:28px 28px 12px;background:#ffffff;">
              <a href="${appUrl}" style="text-decoration:none;">
                <img src="${logoUrl}" alt="${APP_NAME}" width="168" height="37" style="display:block;width:168px;max-width:100%;height:auto;border:0;" loading="eager" />
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 28px 0;">
              ${eyebrow}
              <h1 style="margin:0;font-size:22px;line-height:1.35;font-weight:700;color:#111827;">${options.title}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 28px;font-size:15px;line-height:1.8;color:#374151;">
              ${options.bodyHtml}
              ${cta}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.6;color:#6b7280;">
              You are receiving this email because you have an account with ${APP_NAME}.
              Questions?
              <a href="mailto:support@nexlogs.site" style="color:#111827;text-decoration:underline;">support@nexlogs.site</a>
              · © ${new Date().getFullYear()} ${APP_NAME}
              · <a href="${appUrl}" style="color:#111827;text-decoration:underline;">${siteHost}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** All HTML campaign letters use the professional Nexlogs company standard. */
function buildPlainEmailHtml(options: {
  title: string;
  preheader: string;
  eyebrow?: string;
  bodyHtml: string;
  linkUrl?: string;
  linkLabel?: string;
  now?: Date;
}) {
  return buildCompanyLetterHtml(options);
}

function buildInboxFriendlyEmailHtml(options: {
  title: string;
  preheader: string;
  eyebrow?: string;
  bodyHtml: string;
  linkUrl?: string;
  linkLabel?: string;
  now?: Date;
}) {
  return buildCompanyLetterHtml(options);
}

export const HTML_CAMPAIGN_TEMPLATES: HtmlCampaignTemplate[] = [
  {
    id: 'marketing-december-social-logs-sale',
    name: 'December Social Logs Sale — coming soon (Dec 7–11)',
    category: 'marketing',
    description:
      'Advance notice that the Dec 7–11 sale is coming — all social logs from ₦1,000. Send before Monday.',
    defaultSubject: `${APP_NAME} update — Social Logs Sale, December 7 to 11`,
    html: buildCompanyLetterHtml({
      title: 'Social Logs Sale',
      eyebrow: 'A quick update for our users · December 7 – 11',
      preheader: `${APP_NAME} Social Logs Sale runs December 7 to 11. All social logs from ₦1,000 on ${siteHost}.`,
      bodyHtml: `
              <p style="margin:0 0 16px;">Hello {{name}},</p>
              <p style="margin:0 0 16px;">
                Thank you for being part of <strong>${APP_NAME}</strong>.
                We appreciate everyone who continues to use our platform and support us.
              </p>
              <p style="margin:0 0 16px;">
                As December continues, we wanted to let you know that a special sales period
                is coming up from <strong>December 7 to 11</strong>.
              </p>
              <p style="margin:0 0 16px;">
                During this period, all social logs will be available
                at discounted prices, with offers starting from
                <strong style="color:#f26522;">₦1,000</strong>.
              </p>
              <p style="margin:0 0 16px;">
                Instagram, Facebook, TikTok, and more — visit the marketplace to check
                available products and current prices.
              </p>
              <p style="margin:0;">
                We hope you find something useful. Thank you once again for being with us.
              </p>
              <p style="margin:20px 0 0;color:#4b5563;">
                Best regards,<br/>
                <strong style="color:#111827;">The ${APP_NAME} Team</strong>
              </p>`,
      linkLabel: 'Shop now',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-december-social-logs-sale-live',
    name: 'December Social Logs Sale — LIVE (send Monday)',
    category: 'marketing',
    description:
      'Sale-is-live letter for Monday Dec 7 — all social logs from as low as ₦1,000 through Dec 11. Seasonal logo + orange CTA.',
    defaultSubject: `${APP_NAME} — Social Logs Sale is live from ₦1,000`,
    html: buildCompanyLetterHtml({
      title: 'Social Logs Sale is live',
      eyebrow: 'Now through December 11 · All social logs',
      preheader: `${APP_NAME} Social Logs Sale is live. Get social logs from as low as ₦1,000 through December 11.`,
      bodyHtml: `
              <p style="margin:0 0 16px;">Hello {{name}},</p>
              <p style="margin:0 0 16px;">
                The <strong>${APP_NAME} Social Logs Sale</strong> is now live.
              </p>
              <p style="margin:0 0 16px;">
                From today through <strong>December 11</strong>, all social logs are available
                at discounted prices, with offers starting from as low as
                <strong style="color:#f26522;">₦1,000</strong>.
              </p>
              <p style="margin:0 0 16px;">
                Instagram, Facebook, TikTok, and more are ready on the marketplace.
                Sign in, add wallet funds if your balance is low, then choose what you need.
                Your details will appear under <strong>My Purchases</strong> after checkout.
              </p>
              <p style="margin:0;">
                Thank you for being with us — we hope you find something useful this week.
              </p>
              <p style="margin:20px 0 0;color:#4b5563;">
                Best regards,<br/>
                <strong style="color:#111827;">The ${APP_NAME} Team</strong>
              </p>`,
      linkLabel: 'Shop now',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-intro',
    name: 'Introduce Nexlogs — inbox-friendly',
    category: 'marketing',
    description: 'Plain account-style intro for new contacts. Best chance for Primary inbox.',
    defaultSubject: `About your ${APP_NAME} account`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `${APP_NAME} is a marketplace for digital products. Sign in to browse and manage orders.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                <strong>${APP_NAME}</strong> is a marketplace for digital products — social accounts, tools, and services you can browse and purchase from your account.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                You can add funds, place orders, and track purchases from one place.
              </p>
              <ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Marketplace with clear pricing</li>
                <li>Wallet checkout from your balance</li>
                <li>Order history under My Purchases</li>
              </ul>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-marketplace-update',
    name: 'Marketplace update — inbox-friendly',
    category: 'marketing',
    description: 'Plain note about marketplace updates. Primary-inbox layout.',
    defaultSubject: `A quick marketplace update from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `A short update about listings and products on ${APP_NAME}.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We refreshed the marketplace with new products and updated listings. You can browse anytime from your account.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>What is available</strong></p>
              <ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>New product categories</li>
                <li>Updated pricing on selected items</li>
                <li>Checkout from your wallet balance</li>
              </ul>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-newsletter',
    name: 'Account update — inbox-friendly',
    category: 'marketing',
    description: 'Short multi-section account update. Plain layout for Primary inbox.',
    defaultSubject: `A short update from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `A short update from ${APP_NAME}: marketplace news and a tip for your account.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Here is a short update from ${APP_NAME} — what is new and where to go next.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Marketplace</strong></p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                Visit the marketplace to see current products and newly listed items. You can edit this section with your own highlights before sending.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Tip</strong></p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                Add funds once, then checkout from your wallet for later orders.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-product-highlight',
    name: 'Product highlight — inbox-friendly',
    category: 'marketing',
    description: 'Spotlight one product in plain account style for Primary inbox.',
    defaultSubject: `A product note from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `A short product note from ${APP_NAME}. Open to read more.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We wanted to share a product that may be useful for you. Replace the placeholder below with your product name, price, and a short description before sending.
              </p>
              <p style="margin:0 0 8px;font-size:16px;line-height:1.7;color:#111827;"><strong>[Product name]</strong></p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#374151;">[One sentence about why this product is useful]</p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;"><strong>[Price]</strong></p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-special-offer',
    name: 'Selected items update — inbox-friendly',
    category: 'marketing',
    description: 'Soft pricing update without sale/spam language. Plain Primary-inbox layout.',
    defaultSubject: `Selected items update on ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `Selected items on ${APP_NAME} have updated pricing. Details inside.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Selected products on ${APP_NAME} currently have updated prices. Edit the details below with your actual message before sending.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>[Your update headline]</strong></p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">[Short details — for example selected marketplace items]</p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'account-telegram-marketplace-announcement',
    name: 'Telegram marketplace (inbox-friendly)',
    category: 'account',
    description:
      'Short plain notice that Telegram is on the marketplace. Best for Primary inbox.',
    defaultSubject: `Telegram is now on the ${APP_NAME} marketplace`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `Telegram is now available on the ${APP_NAME} marketplace.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                <strong>Telegram</strong> is now on the ${APP_NAME} marketplace. Open the Marketplace, choose the <strong>Telegram</strong> category, and pay from your wallet.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                After you buy, copy your <strong>Order ID</strong> from <strong>My Purchases</strong> and send it to support using the <strong>Telegram button</strong> on the site.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'account-instagram-marketplace-announcement',
    name: 'Instagram marketplace (inbox-friendly)',
    category: 'account',
    description:
      'Plain account note that Instagram is live. Soft stock reminder without promo banners — best chance for Primary inbox.',
    defaultSubject: `Instagram is now available on ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `Instagram is now on the ${APP_NAME} marketplace. Stock is limited, so check while it is available.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Just a quick note from your <strong>${APP_NAME}</strong> account: <strong>Instagram</strong> is now available on the marketplace.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                You can open the marketplace, choose the <strong>Instagram</strong> category, and pay from your wallet as usual.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Current stock is limited. If you need Instagram for your next order, it is best to get it while it is still available.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                After purchase, your details will appear under <strong>My Purchases</strong>. If you need help, reply to this email or message support on Telegram.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-buy-numbers-sms',
    name: 'Buy Numbers — SMS verification (inbox-friendly)',
    category: 'marketing',
    description:
      'Plain account notice for SMS verification numbers. Use this instead of promo-style SMS emails.',
    defaultSubject: `SMS verification on ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `You can reserve a phone number on ${APP_NAME} and receive SMS codes in your account.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                You can <strong>buy a temporary phone number</strong> on ${APP_NAME} and receive SMS verification codes directly in your account.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Use it for account verification when you need a fresh number in a specific country.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Works with services like</strong></p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.8;color:#374151;">
                WhatsApp, Facebook, Instagram, Google, Telegram, TikTok, Twitter, Snapchat, Discord, Microsoft, Apple, and more.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>How it works</strong></p>
              <ol style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Sign in and open <strong>Buy Numbers</strong></li>
                <li>Choose your <strong>country</strong> and <strong>service</strong></li>
                <li>Confirm and pay from your <strong>wallet balance</strong></li>
                <li>Tap <strong>Get SMS Code</strong> when the message arrives</li>
              </ol>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                Need wallet funds first? Open
                <a href="${appUrl}/add-funds" style="color:#111827;text-decoration:underline;">Add Funds</a>
                from your account menu.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open Buy Numbers',
      linkUrl: `${appUrl}/buy-numbers`,
    }),
  },
  {
    id: 'account-buy-numbers-services',
    name: 'Buy Numbers — Service 1 & 2 (inbox-friendly)',
    category: 'account',
    description:
      'Plain account notice for SMS verification with Service 1 (SMS Pool) and Service 2 (5sim). Best for Primary inbox.',
    defaultSubject: `Number verification on ${APP_NAME} — Service 1 and Service 2`,
    html: buildInboxFriendlyEmailHtml({
      title: 'Number verification update',
      preheader: `You now have two SMS verification options on ${APP_NAME} — Service 1 and Service 2.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We updated <strong>Buy Numbers</strong> on ${APP_NAME}. You can now choose between two verification services when you need a temporary phone number and SMS code.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Service 1</strong></p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                Our original SMS Pool option. Pick a country and service, pay from your wallet, then tap <strong>Get SMS Code</strong> when the message arrives.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Service 2</strong></p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                A second provider with more countries and operators — useful for WhatsApp, Telegram, Google, Facebook, and other apps when Service 1 has no stock.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>How to use it</strong></p>
              <ol style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Sign in and open <strong>Buy Numbers</strong></li>
                <li>Select <strong>Service 1</strong> or <strong>Service 2</strong></li>
                <li>Choose country and app (for example WhatsApp)</li>
                <li>Pay from your wallet and wait for the code on the page</li>
              </ol>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                If one service has no numbers for your country, try the other. Add wallet funds first if your balance is low.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open Buy Numbers',
      linkUrl: `${appUrl}/buy-numbers`,
    }),
  },
  {
    id: 'account-no-purchase-yet-inbox',
    name: 'No purchase yet — inbox-friendly',
    category: 'account',
    description:
      'Plain account note for users who signed up but have not bought anything yet. Invite them to reply if they need a product.',
    defaultSubject: `A quick note about your ${APP_NAME} account`,
    html: buildInboxFriendlyEmailHtml({
      title: `Your ${APP_NAME} account`,
      preheader: `We noticed you have not made a purchase on ${APP_NAME} yet. Reply if you need something we do not list.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We noticed that since you created your <strong>${APP_NAME}</strong> account, you have not made a purchase yet.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                If you are looking for verified accounts, RDP, SMS verification numbers, or other digital products, you can browse our marketplace anytime from your account.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                If you do not see the product you need listed on the site, <strong>reply to this email</strong> and tell us what you are looking for. We will do our best to help or add it for you.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Browse marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'account-wallet-sms-guide-inbox',
    name: 'Add funds & SMS guide — inbox-friendly',
    category: 'account',
    description:
      'How to add wallet funds (exact amount), Service 1 for verification, and Service 2 for WhatsApp. Plain layout for Primary inbox.',
    defaultSubject: `How to add funds and use SMS verification on ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: 'Add funds and SMS verification',
      preheader: `Add wallet funds on ${APP_NAME}, pay the exact amount shown, then use Service 1 or Service 2 for SMS codes.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Here is a short guide to adding funds and using our SMS verification services on <strong>${APP_NAME}</strong>.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>How to add funds</strong></p>
              <ol style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Sign in and open <strong>Add Funds</strong> from your account menu</li>
                <li>Enter the amount you want to add</li>
                <li>Complete payment and transfer the <strong>exact amount</strong> shown on the payment page — not more, not less</li>
                <li>Wait for your wallet to be credited, then use your balance for purchases</li>
              </ol>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Service 1 — SMS verification</strong></p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                Use <strong>Service 1</strong> on <strong>Buy Numbers</strong> for most SMS verification needs. Choose your country and app, pay from your wallet, then tap <strong>Get SMS Code</strong> when the message arrives.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Service 2 — WhatsApp and more</strong></p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                Use <strong>Service 2</strong> when you need <strong>WhatsApp</strong> verification or when Service 1 has no numbers for your country. It offers more countries and operators for apps like WhatsApp, Telegram, Google, and Facebook.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Quick steps</strong></p>
              <ol style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Add enough funds to your wallet first</li>
                <li>Open <strong>Buy Numbers</strong> and pick <strong>Service 1</strong> or <strong>Service 2</strong></li>
                <li>Select country and app (for WhatsApp, use Service 2)</li>
                <li>Pay from your wallet and wait for the code on the page</li>
              </ol>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                If one service is out of stock, try the other. You can also reply to this email if you need help.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open Add Funds',
      linkUrl: `${appUrl}/add-funds`,
    }),
  },
  {
    id: 'account-buy-numbers-announcement',
    name: 'Buy Numbers launch (inbox-friendly)',
    category: 'account',
    description: 'Plain account-style notice — best choice for Primary inbox (not Promotions).',
    defaultSubject: `You can now use Buy Numbers on ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: 'Buy Numbers on Nexlogs',
      preheader: `A quick note about SMS verification on ${APP_NAME} — WhatsApp, Facebook, and other services.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We added <strong>Buy Numbers</strong> to your ${APP_NAME} account. You can reserve a phone number and receive SMS verification codes on the website when you need to verify an account.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                It works with WhatsApp, Facebook, Instagram, Google, Telegram, TikTok, and many other services. Choose a country, pick the service, pay from your wallet, then open <strong>Get SMS Code</strong> when the message arrives.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                If your wallet balance is low, add funds first from your account menu. Numbers are for legitimate verification only.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open Buy Numbers',
      linkUrl: `${appUrl}/buy-numbers`,
    }),
  },
  {
    id: 'account-reengagement-inbox',
    name: 'We miss you — inbox-friendly (SMS + services)',
    category: 'account',
    description:
      'Plain account-style re-engagement like a personal update. Includes SMS verification. Best for Primary inbox — not Promotions.',
    defaultSubject: `A note from ${APP_NAME} for your account`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `We would like to see you back on ${APP_NAME}. SMS verification, marketplace, and RDP are on your account.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hello {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We miss having you on <strong>${APP_NAME}</strong>.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Happy new week. We hope this week brings you success and great opportunities.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We have added and improved services on your account, including:
              </p>
              <ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li><strong>SMS verification (Buy Numbers)</strong> — Service 1 and Service 2 for WhatsApp, Telegram, Google, Facebook, and more</li>
                <li><strong>Marketplace</strong> — verified social media accounts and digital products</li>
                <li><strong>Windows RDP</strong> — remote desktop plans paid from your wallet</li>
                <li><strong>Wallet and order history</strong> — add funds, purchase, and track deliveries in one place</li>
                <li><strong>Support</strong> — Telegram and email when you need help</li>
              </ul>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Log in today to explore what is new. If you plan to use SMS verification or buy products, add funds to your wallet first from your account menu.
              </p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">
                <a href="${appUrl}/buy-numbers" style="color:#111827;text-decoration:underline;">Open Buy Numbers (SMS verification)</a>
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Thank you for being a valued member of the ${APP_NAME} community. We would love to see you back.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Have a productive week,<br/>
                <strong style="color:#111827;">Team ${APP_NAME}</strong>
              </p>`,
      linkLabel: `Sign in to ${APP_NAME}`,
      linkUrl: `${appUrl}/login`,
    }),
  },
  {
    id: 'account-new-week-inbox',
    name: 'Happy new week — inbox-friendly',
    category: 'account',
    description:
      'Short personal weekly greeting — no product list, no buy language. Best chance for Gmail Primary.',
    defaultSubject: 'Happy new week',
    html: buildInboxFriendlyEmailHtml({
      title: 'Happy new week',
      preheader: 'Hope this week starts well for you.',
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hello {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Happy new week. I hope your weekend went well and that this week starts on a good note.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Just a short hello from ${APP_NAME}. Your account is here whenever you need it — no rush.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Have a good week,<br/>
                <strong style="color:#111827;">Team ${APP_NAME}</strong>
              </p>`,
      linkLabel: `Open your ${APP_NAME} account`,
      linkUrl: `${appUrl}/login`,
    }),
  },
  {
    id: 'account-daily-opportunity',
    name: 'Every day is a new opportunity — inbox-friendly',
    category: 'account',
    description:
      'Daily-opportunity message in a plain Primary-inbox layout — no dark promo card, no banners.',
    defaultSubject: `Every Day Is a New Opportunity with ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: `Every Day Is a New Opportunity with ${APP_NAME}`,
      preheader: `Whether you need social accounts, SMS verification numbers, or RDP — ${siteHost} is ready when you are.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hello {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Whether you need to purchase premium social media accounts, verify apps and websites with reliable virtual numbers, grow your social media presence, or get a remote desktop plan, <strong>${siteHost}</strong> has everything you need — all in one secure and trusted platform.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Join thousands of users who trust ${APP_NAME} for fast, reliable, and seamless digital services. Whatever your goals are today, we are here to help you achieve them.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Visit ${siteHost} today and make the most of every opportunity.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                The ${APP_NAME} Team
              </p>`,
      linkLabel: `Visit ${siteHost}`,
      linkUrl: `${appUrl}`,
    }),
  },
  {
    id: 'account-december-christmas-inbox',
    name: 'Happy December + Merry Christmas (inbox-friendly)',
    category: 'account',
    description:
      'December greeting with Merry Christmas in advance and a soft nudge to get social logs on Nexlogs. Plain Primary-inbox layout — no banners or hard sell.',
    defaultSubject: `Happy December and Merry Christmas in advance from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: 'Happy December',
      preheader: `Happy new month and Merry Christmas in advance from ${APP_NAME}. Get the social logs you need for December.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hello {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Happy new month — welcome to <strong>December</strong>. Merry Christmas in advance.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We hope this month is calm, fruitful, and kind to your plans. If you want to bag out this December, get the social logs and accounts you need from <strong>${APP_NAME}</strong> while they are available.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Sign in, add wallet funds if your balance is low, then choose what you need from the marketplace. Your details will appear under <strong>My Purchases</strong> after checkout.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Thank you for being with ${APP_NAME}. Wishing you a strong December and a joyful Christmas season.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Warm regards,<br/>
                <strong style="color:#111827;">Team ${APP_NAME}</strong>
              </p>`,
      linkLabel: `Open your ${APP_NAME} account`,
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'account-october-independence-inbox',
    name: 'Happy New Month + Independence Day (inbox-friendly)',
    category: 'account',
    description:
      'October 1 double greeting — Happy New Month and Nigeria Independence Day together. Prefer Product Announcement for Primary inbox.',
    defaultSubject: `Happy new month and Independence Day from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: 'Happy new month and Independence Day',
      preheader: `Happy new month and Happy Independence Day from ${APP_NAME}. Wishing you a peaceful celebration and a strong October.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hello {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Happy new month and Happy Independence Day. Welcome to <strong>October</strong> — we hope you have a peaceful celebration and a strong month ahead.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                If you need logs or accounts this month, browse the marketplace. Add wallet funds if your balance is low; details appear under <strong>My Purchases</strong> after checkout.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Thank you for trusting ${APP_NAME}. Enjoy the day.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Warm regards,<br/>
                <strong style="color:#111827;">Team ${APP_NAME}</strong>
              </p>`,
      linkLabel: `Open your ${APP_NAME} account`,
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'account-new-month-september-inbox',
    name: 'Happy September — inbox-friendly',
    category: 'account',
    description:
      'September new-month wish with a soft note to pick up logs before December. Plain Primary-inbox layout — pair with Product Announcement for best delivery.',
    defaultSubject: `Happy September from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `Welcome to September from ${APP_NAME}. Four months to 2027 — get set for December when you are ready.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hello {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Happy new month — welcome to <strong>September</strong>. We hope this month brings you good energy and strong results.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Only four months remain before 2027. If you want to be set for December, now is a good time to pick up the logs and accounts you need from the marketplace.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Sign in, add wallet funds if your balance is low, then choose what you need. Your details will appear under <strong>My Purchases</strong> after checkout.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Thank you for being with ${APP_NAME}. We wish you a calm and successful September.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Warm regards,<br/>
                <strong style="color:#111827;">Team ${APP_NAME}</strong>
              </p>`,
      linkLabel: `Open your ${APP_NAME} account`,
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'account-new-month-inbox',
    name: 'Happy August — inbox-friendly',
    category: 'account',
    description:
      'August new-month wish mixed with a soft account note that products and SMS are available on Nexlogs. Plain Primary-inbox layout — no promo banners or hard sell.',
    defaultSubject: `Happy August from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `Wishing you a peaceful August from ${APP_NAME}. Your account is ready if you need anything this month.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hello {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Happy new month — welcome to <strong>August</strong>. We hope this month treats you kindly and that your plans go well.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                A short note from us at <strong>${APP_NAME}</strong>: whenever you need digital products, SMS verification numbers, or an RDP plan, you can purchase them from your account the same way you always have.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Here is what is available for you this month:
              </p>
              <ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li><strong>Marketplace</strong> — browse and purchase digital products with your wallet</li>
                <li><strong>SMS verification</strong> — reserve a number and receive codes on the site (Service 1 and Service 2)</li>
                <li><strong>Purchase RDP</strong> — Windows remote desktop plans when you need one</li>
                <li><strong>My Purchases</strong> — open delivered details anytime after you buy</li>
              </ul>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                If you need something this August, sign in, add funds if your balance is low, then choose what you need from the marketplace or Buy Numbers. No rush — we are here when you are ready.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Thank you for being with ${APP_NAME}. We wish you a calm and successful August.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Warm regards,<br/>
                <strong style="color:#111827;">Team ${APP_NAME}</strong>
              </p>`,
      linkLabel: `Open your ${APP_NAME} account`,
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-reengagement',
    name: 'We miss you — inbox-friendly',
    category: 'marketing',
    description: 'Gentle re-engagement as a plain account note for Primary inbox.',
    defaultSubject: `A note from ${APP_NAME} for your account`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `It has been a while since your last visit to ${APP_NAME}. Your account is still ready.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                It has been a while since your last visit. Our marketplace has grown since then — new products, smoother checkout, and the same support team if you need help.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Sign in anytime to browse, add funds, or pick up where you left off.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-minimal-cta',
    name: 'Quick note — inbox-friendly',
    category: 'marketing',
    description: 'Short plain message with one soft link. Primary-inbox layout.',
    defaultSubject: `Quick note from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `A short update from ${APP_NAME} — open to read more.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                [Write your message here — keep it clear, helpful, and focused on one action.]
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'welcome-message',
    name: 'Welcome message',
    category: 'account',
    description: 'Onboarding email for new registered users.',
    defaultSubject: `Welcome to ${APP_NAME}`,
    html: buildPlainEmailHtml({
      title: 'Welcome message',
      preheader: `Welcome to ${APP_NAME}. Sign in to browse the marketplace and manage your orders.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Thank you for creating an account on <strong>${APP_NAME}</strong>. Your profile is set up and you can sign in at any time.
              </p>
              <p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#374151;">A few things you can do from your account:</p>
              <ul style="margin:0 0 20px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Browse products on the marketplace</li>
                <li>Add funds to your account balance</li>
                <li>View your order history</li>
              </ul>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>How to add funds</strong></p>
              <ol style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Sign in to your account at ${siteHost}</li>
                <li>Open <a href="${appUrl}/add-funds" style="color:#111827;text-decoration:underline;">Add Funds</a> from your account menu</li>
                <li>Enter an amount and follow the steps to complete payment</li>
              </ol>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>How to purchase a product</strong></p>
              <ol style="margin:0;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Visit the <a href="${appUrl}/marketplace" style="color:#111827;text-decoration:underline;">marketplace</a> and choose a product</li>
                <li>Open the product page and select the option you need</li>
                <li>Confirm your order — payment is taken from your account balance</li>
                <li>Find your order details under <a href="${appUrl}/purchases" style="color:#111827;text-decoration:underline;">My Purchases</a></li>
              </ol>
              <p style="margin:20px 0 0;font-size:14px;line-height:1.6;color:#6b7280;">You received this because you registered at ${siteHost}.</p>`,
      linkLabel: 'Go to marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'wallet-manual-credit-notice',
    name: 'Wallet credit notice',
    category: 'account',
    description:
      'Notify a user their wallet was credited (₦7,000) after a delayed deposit. Includes fix notice for add-funds.',
    defaultSubject: `Your ${APP_NAME} wallet has been updated — ₦7,000 added`,
    html: buildInboxFriendlyEmailHtml({
      title: 'Wallet updated',
      preheader: `₦7,000 has been added to your ${APP_NAME} wallet. The add-funds issue is fixed.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Your wallet balance on <strong>${APP_NAME}</strong> has been updated. We are sorry your payment
                did not show in your account right away — that was our mistake, not yours.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Amount added:</strong> ₦7,000</p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#111827;"><strong>Status:</strong> Funds added to your wallet</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We have also fixed the issue that caused your payment not to appear. You can now add funds
                through your account without running into the same problem.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                You can sign in and use your balance to purchase products on the marketplace whenever you are ready.
              </p>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.7;color:#6b7280;">
                If anything still looks wrong in your account, reply to this email and we will help.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'service-restored',
    name: 'Service restored',
    category: 'account',
    description:
      'Notify users that maintenance is complete. Includes add-funds, marketplace links, and Telegram support.',
    defaultSubject: `${APP_NAME} service restored — you can add funds and shop again`,
    html: buildPlainEmailHtml({
      title: 'Service restored',
      preheader: `${APP_NAME} service restored. You can now add funds, purchase, and reach support on Telegram.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hello {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                The scheduled work on <strong>${APP_NAME}</strong> has been completed. All systems are now operational.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>What you can do now</strong></p>
              <ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li><strong>Add funds</strong> to your wallet in Naira (NGN)</li>
                <li><strong>Browse the marketplace</strong> and place orders</li>
                <li>Access your <strong>order history</strong> and purchase details</li>
              </ul>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">Everything is back to normal. Thank you for your patience.</p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Support</strong></p>
              <ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li><strong>Telegram:</strong> <a href="${telegramSupportUrl}" style="color:#111827;text-decoration:underline;">@nexlogs</a></li>
                <li><strong>Support page:</strong> <a href="${appUrl}/support" style="color:#111827;text-decoration:underline;">${siteHost}/support</a></li>
                <li><strong>Email:</strong> <a href="mailto:support@nexlogs.site" style="color:#111827;text-decoration:underline;">support@nexlogs.site</a></li>
              </ul>
              <p style="margin:0 0 12px;font-size:15px;line-height:1.7;color:#111827;">Thank you for being part of ${APP_NAME}.</p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#6b7280;">This notification is sent to registered users of ${siteHost}. If you have feedback, reply to this email.</p>`,
      linkLabel: 'Open marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'website-navigation-guide',
    name: 'Website navigation guide',
    category: 'account',
    description: 'Step-by-step guide to menus, marketplace, wallet, and support.',
    defaultSubject: `How to navigate ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: `How to navigate ${APP_NAME}`,
      preheader: `A quick tour of ${APP_NAME} — marketplace, wallet, purchases, and help.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Here is a simple guide to finding your way around <strong>${APP_NAME}</strong>. Sign in at
                <a href="${appUrl}/login" style="color:#111827;text-decoration:underline;">${siteHost}/login</a>
                to access everything below.
              </p>
              <p style="margin:0 0 8px;font-size:15px;font-weight:700;color:#111827;">1. Main menu (top left)</p>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.8;color:#374151;">
                Tap the menu icon to open the side panel. From there you can go to Marketplace, Purchase RDP, My Purchases, Buy Numbers, and Need help?.
              </p>
              <p style="margin:0 0 8px;font-size:15px;font-weight:700;color:#111827;">2. Top navigation links</p>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.8;color:#374151;">
                Use the header links for quick access to <a href="${appUrl}/" style="color:#111827;text-decoration:underline;">Home</a>,
                <a href="${appUrl}/marketplace" style="color:#111827;text-decoration:underline;">Marketplace</a>,
                <a href="${appUrl}/about" style="color:#111827;text-decoration:underline;">About</a>, and
                <a href="${appUrl}/support" style="color:#111827;text-decoration:underline;">Support</a>.
              </p>
              <p style="margin:0 0 8px;font-size:15px;font-weight:700;color:#111827;">3. Your account menu (top right)</p>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.8;color:#374151;">
                Click your profile icon to see your wallet balance, open
                <a href="${appUrl}/profile" style="color:#111827;text-decoration:underline;">Profile</a>,
                go to <a href="${appUrl}/add-funds" style="color:#111827;text-decoration:underline;">Add Funds</a>, or sign out.
              </p>
              <p style="margin:0 0 8px;font-size:15px;font-weight:700;color:#111827;">4. Buy a product (quick steps)</p>
              <ol style="margin:0 0 16px;padding-left:20px;font-size:14px;line-height:1.9;color:#374151;">
                <li>Add money via <a href="${appUrl}/add-funds" style="color:#111827;text-decoration:underline;">Add Funds</a></li>
                <li>Open the <a href="${appUrl}/marketplace" style="color:#111827;text-decoration:underline;">Marketplace</a> and pick a product</li>
                <li>Confirm your order — payment comes from your wallet balance</li>
                <li>Check delivery under <a href="${appUrl}/purchases" style="color:#111827;text-decoration:underline;">My Purchases</a></li>
              </ol>
              <p style="margin:0 0 8px;font-size:15px;font-weight:700;color:#111827;">5. Help and footer links</p>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.8;color:#374151;">
                Visit <a href="${appUrl}/faq" style="color:#111827;text-decoration:underline;">FAQ</a> for common questions,
                <a href="${appUrl}/support" style="color:#111827;text-decoration:underline;">Support</a> for help, or email
                <a href="mailto:support@nexlogs.site" style="color:#111827;text-decoration:underline;">support@nexlogs.site</a>.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'account-service-restored-marketplace-notice',
    name: 'Services restored + more products (inbox-friendly)',
    category: 'account',
    description:
      'Tell users services are back, more products were added, shop the marketplace, and contact support if anything fails.',
    defaultSubject: `${APP_NAME} is restored — more products are live on the marketplace`,
    html: buildInboxFriendlyEmailHtml({
      title: 'Services restored',
      preheader: `${APP_NAME} is fully restored with more products. Visit the marketplace to place your order, or contact support if you hit an error.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Good news — <strong>${APP_NAME} services have been restored</strong>. Thank you for your patience while we investigated and improved the platform.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We have also <strong>added more products</strong> to the marketplace. You can sign in now and place your order whenever you are ready.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>What to do next</strong></p>
              <ol style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Open the <strong>marketplace</strong></li>
                <li>Choose the product you need</li>
                <li>Complete checkout from your wallet</li>
              </ol>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                If you run into any error while ordering or using your account, please <strong>chat with support</strong> and we will help you right away.
              </p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                Telegram support:
                <a href="${telegramSupportUrl}" style="color:#111827;text-decoration:underline;">@nexlogs</a>
                &nbsp;·&nbsp;
                Email:
                <a href="mailto:support@nexlogs.site" style="color:#111827;text-decoration:underline;">support@nexlogs.site</a>
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you for staying with us,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Go to the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'marketing-join-community-inbox',
    name: 'Join community — WhatsApp, TikTok, Instagram (inbox-friendly)',
    category: 'marketing',
    description:
      'Plain Primary-inbox notice inviting users to join the WhatsApp community and follow Nexlogs on TikTok and Instagram.',
    defaultSubject: `Join the ${APP_NAME} community on WhatsApp`,
    html: buildInboxFriendlyEmailHtml({
      title: 'Join our community',
      preheader: `Join the ${APP_NAME} WhatsApp community and follow us on TikTok and Instagram for updates and support.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We want you closer to updates and support. Join the <strong>${APP_NAME} WhatsApp community</strong> and follow us on <strong>TikTok</strong> and <strong>Instagram</strong>.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Join and follow here</strong></p>
              <ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.9;color:#374151;">
                <li>
                  WhatsApp community:
                  <a href="${whatsappCommunityUrl}" style="color:#111827;text-decoration:underline;">Join the group</a>
                </li>
                <li>
                  TikTok:
                  <a href="${tiktokUrl}" style="color:#111827;text-decoration:underline;">@nexlogs</a>
                </li>
                <li>
                  Instagram:
                  <a href="${instagramUrl}" style="color:#111827;text-decoration:underline;">@nexlogs</a>
                </li>
              </ul>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                You can keep using the marketplace as usual. These channels are the best way to hear news first and reach us quickly when you need help.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you for being with us,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Join WhatsApp community',
      linkUrl: whatsappCommunityUrl,
    }),
  },
  {
    id: 'account-service-investigation-notice',
    name: 'Service investigation notice (inbox-friendly)',
    category: 'account',
    description:
      'Notify all users that you are investigating an issue and improving services. Promise a follow-up when restored.',
    defaultSubject: `We are investigating an issue and improving ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: 'Service update',
      preheader: `We are investigating a reported issue and improving ${APP_NAME}. We will email you again once everything is restored.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We are writing to let you know that our team is currently <strong>investigating a reported issue</strong> and actively <strong>improving our services</strong> on ${APP_NAME}.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Some features may not work as expected while this work is underway. Thank you for your patience and understanding.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                <strong>Once everything is fully restored, we will send you another update</strong> so you know services are back to normal.
              </p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                If you need help with an order or your wallet in the meantime, reply to this email or contact us on Telegram at
                <a href="${telegramSupportUrl}" style="color:#111827;text-decoration:underline;">@nexlogs</a>.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you for being with us,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open support',
      linkUrl: `${appUrl}/support`,
    }),
  },
  {
    id: 'account-platform-improvement-notice',
    name: 'Platform improvements (inbox-friendly)',
    category: 'account',
    description:
      'Let all users know you are improving the site and adding more products. Plain layout for Primary inbox.',
    defaultSubject: `We're improving ${APP_NAME} — more products coming soon`,
    html: buildInboxFriendlyEmailHtml({
      title: 'We are improving our services',
      preheader: `${APP_NAME} is being updated with better service and more products. We will email you when everything is ready.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We wanted to let you know that we are <strong>currently working on ${APP_NAME}</strong> to improve our services and give you a better experience.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Our team is also <strong>adding more products</strong> to the marketplace and making updates across the platform. You may notice small changes while we work — thank you for your patience.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                <strong>Once everything is ready, we will send you another update</strong> so you can see what is new.
              </p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                You can still sign in, add funds to your wallet, and use the marketplace as usual. If you need help at any time, reply to this email or contact us on Telegram.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you for being with us,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Visit the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'account-domain-migration-notice',
    name: 'Domain move to nexlogs.site (inbox-friendly)',
    category: 'account',
    description:
      'Notify all users that Nexlogs moved from nexlogs.store to nexlogs.site. Plain account notice for Primary inbox.',
    defaultSubject: `Important update: ${APP_NAME} is now at nexlogs.site`,
    html: buildInboxFriendlyEmailHtml({
      title: 'We moved to nexlogs.site',
      preheader: `Your ${APP_NAME} login details are unchanged. Our website is now at nexlogs.site.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We are writing with a short account update. ${APP_NAME} has moved from <strong>nexlogs.store</strong> to <strong>nexlogs.site</strong>.
              </p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We are sorry for any inconvenience this may have caused while we completed the move.
              </p>
              <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#111827;"><strong>Your account is unchanged</strong></p>
              <ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.8;color:#374151;">
                <li>Sign in with the <strong>same email and password</strong> you used before</li>
                <li>Your wallet balance, orders, and purchase history are still on your account</li>
                <li>Google sign-in continues to work on the new site</li>
              </ul>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Please bookmark our new address: <strong>${siteHost}</strong>
              </p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#374151;">
                If a link still opens the old domain, use
                <a href="${appUrl}/login" style="color:#111827;text-decoration:underline;">${siteHost}/login</a>
                instead. Need help? Reply to this email or contact
                <a href="mailto:support@nexlogs.site" style="color:#111827;text-decoration:underline;">support@nexlogs.site</a>.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you for staying with us,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Sign in to Nexlogs',
      linkUrl: `${appUrl}/login`,
    }),
  },
  {
    id: 'blank',
    name: 'Blank HTML',
    category: 'general',
    description: 'Start from scratch with logo and greeting only.',
    html: buildPlainEmailHtml({
      title: 'Email',
      preheader: `A plain email from ${APP_NAME}.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Write your message here.</p>`,
    }),
  },
  {
    id: 'announcement',
    name: 'Simple announcement — inbox-friendly',
    category: 'general',
    description: 'General update in plain Primary-inbox layout.',
    defaultSubject: `Update from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `An update from ${APP_NAME} for you.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                We have an update for you on ${APP_NAME}. Add your announcement text here.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
  {
    id: 'promo',
    name: 'Marketplace note — inbox-friendly',
    category: 'general',
    description: 'Soft marketplace reminder. Plain Primary-inbox layout.',
    defaultSubject: `A note from ${APP_NAME}`,
    html: buildInboxFriendlyEmailHtml({
      title: APP_NAME,
      preheader: `A short note about what is available on ${APP_NAME}.`,
      bodyHtml: `
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hi {{name}},</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">
                Check out what is available on our marketplace today. Your account is ready whenever you need it.
              </p>
              <p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">
                Thank you,<br/>
                <strong style="color:#111827;">The ${APP_NAME} team</strong>
              </p>`,
      linkLabel: 'Open the marketplace',
      linkUrl: `${appUrl}/marketplace`,
    }),
  },
];

export const DEFAULT_HTML_CAMPAIGN_SUBJECT = `Update from ${APP_NAME}`;

export const WELCOME_CAMPAIGN_SUBJECT = `Welcome to ${APP_NAME}`;

export function getHtmlCampaignTemplate(id: string) {
  return HTML_CAMPAIGN_TEMPLATES.find((template) => template.id === id);
}

export function getHtmlCampaignTemplatesByCategory(category: HtmlCampaignTemplateCategory) {
  return HTML_CAMPAIGN_TEMPLATES.filter((template) => template.category === category);
}

export const MARKETING_HTML_CAMPAIGN_TEMPLATES = getHtmlCampaignTemplatesByCategory('marketing');
