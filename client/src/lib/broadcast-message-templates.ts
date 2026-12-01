import { APP_NAME } from '@/constants';

export type BroadcastMessageTemplateCategory = 'new-month' | 'products' | 'general';

export interface BroadcastMessageTemplate {
  id: string;
  name: string;
  category: BroadcastMessageTemplateCategory;
  description?: string;
  subject: string;
  message: string;
  inboxFriendly?: boolean;
  /** When true, at least one product must be selected before sending. */
  requiresProducts?: boolean;
}

export const BROADCAST_MESSAGE_TEMPLATE_CATEGORIES: {
  id: BroadcastMessageTemplateCategory;
  label: string;
}[] = [
  { id: 'new-month', label: 'New month' },
  { id: 'products', label: 'Product updates' },
  { id: 'general', label: 'General' },
];

export const BROADCAST_MESSAGE_TEMPLATES: BroadcastMessageTemplate[] = [
  {
    id: 'happy-december-christmas-2026',
    name: 'Happy December + Merry Christmas (inbox-friendly)',
    category: 'new-month',
    description:
      'December greeting with Merry Christmas in advance and a soft note to get social logs on Nexlogs. Plain copy for Primary inbox — send via Product Announcement.',
    subject: `Happy December and Merry Christmas in advance from ${APP_NAME}`,
    inboxFriendly: true,
    requiresProducts: false,
    message: `Happy new month — welcome to December. Merry Christmas in advance.

We hope this month is calm, fruitful, and kind to your plans. If you want to bag out this December, get the social logs and accounts you need from ${APP_NAME} while they are available.

Browse the marketplace below, add wallet funds if your balance is low, and your details will appear in My Purchases after checkout.

Thank you for being with ${APP_NAME}. Wishing you a strong December and a joyful Christmas season.
Team ${APP_NAME}`,
  },
  {
    id: 'happy-october-independence-2026',
    name: 'Happy New Month + Independence Day (inbox-friendly)',
    category: 'new-month',
    description:
      'October 1 double greeting — Happy New Month and Nigeria Independence Day in one note. Use Product Announcement for Primary inbox.',
    subject: `Happy new month and Independence Day from ${APP_NAME}`,
    inboxFriendly: true,
    requiresProducts: false,
    message: `Happy new month and Happy Independence Day. Welcome to October — we hope you have a peaceful celebration and a strong month ahead.

If you need logs or accounts this month, browse the marketplace below. Add wallet funds if your balance is low; details appear in My Purchases after checkout.

Thank you for trusting ${APP_NAME}. Enjoy the day,
Team ${APP_NAME}`,
  },
  {
    id: 'happy-september-2026',
    name: 'Happy September — December ready (inbox-friendly)',
    category: 'new-month',
    description:
      'Welcome to September, four months to 2027, soft nudge to pick up logs before December. Best for Primary inbox when sent via Product Announcement.',
    subject: `Happy September from ${APP_NAME}`,
    inboxFriendly: true,
    requiresProducts: false,
    message: `Happy new month — welcome to September. We hope this month brings you good energy and strong results.

Only four months remain before 2027. If you want to be set for December, now is a good time to pick up the logs and accounts you need from the marketplace below.

Browse the products listed, add wallet funds if your balance is low, and your details will appear in My Purchases after checkout.

Thank you for being with ${APP_NAME}.
Team ${APP_NAME}`,
  },
  {
    id: 'products-default',
    name: 'New products available',
    category: 'products',
    description: 'Standard marketplace product announcement with a short intro.',
    subject: `New products available on ${APP_NAME}`,
    inboxFriendly: true,
    requiresProducts: true,
    message:
      'We just added new products to the marketplace. Browse the list below and click any product to view details.',
  },
  {
    id: 'happy-new-week',
    name: 'Happy new week — inbox-friendly',
    category: 'general',
    description: 'Short personal weekly greeting. Pair with selected products below.',
    subject: 'Happy new week',
    inboxFriendly: true,
    requiresProducts: false,
    message: `Happy new week. I hope your weekend went well and that this week starts on a good note.

Just a short hello from ${APP_NAME}. Your account is here whenever you need it — browse the products below when you are ready.

Have a good week,
Team ${APP_NAME}`,
  },
  {
    id: 'restock-reminder',
    name: 'Fresh stock reminder — inbox-friendly',
    category: 'products',
    description: 'Soft note that selected products are available again.',
    subject: `Fresh stock on ${APP_NAME}`,
    inboxFriendly: true,
    requiresProducts: true,
    message: `Hi there,

A quick note from ${APP_NAME}: the products below are available on the marketplace right now. Open any listing to view details and complete your order from your wallet.

Thank you,
Team ${APP_NAME}`,
  },
];

export const DEFAULT_BROADCAST_TEMPLATE_ID = 'products-default';

export function getBroadcastMessageTemplate(id: string) {
  return BROADCAST_MESSAGE_TEMPLATES.find((template) => template.id === id);
}

export function broadcastTemplateRequiresProducts(templateId: string): boolean {
  return getBroadcastMessageTemplate(templateId)?.requiresProducts ?? true;
}

export function getBroadcastMessageTemplatesByCategory(category: BroadcastMessageTemplateCategory) {
  return BROADCAST_MESSAGE_TEMPLATES.filter((template) => template.category === category);
}
