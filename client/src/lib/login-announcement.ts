/** Shown once per login session (cleared on logout). */
const SESSION_KEY = 'nexlogs-login-announcement-seen';

export function hasSeenLoginAnnouncement(userId: string) {
  try {
    return sessionStorage.getItem(`${SESSION_KEY}:${userId}`) === '1';
  } catch {
    return false;
  }
}

export function markLoginAnnouncementSeen(userId: string) {
  try {
    sessionStorage.setItem(`${SESSION_KEY}:${userId}`, '1');
  } catch {
    // Ignore storage errors (private browsing, etc.).
  }
}

/** Call on sign-out so the next login shows the announcement again. */
export function clearLoginAnnouncementForUser(userId?: string | null) {
  try {
    if (userId) {
      sessionStorage.removeItem(`${SESSION_KEY}:${userId}`);
      return;
    }
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (key?.startsWith(`${SESSION_KEY}:`)) keysToRemove.push(key);
    }
    keysToRemove.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Ignore storage errors.
  }
}

export type LoginAnnouncementContent = {
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
};

const DEFAULT_DECEMBER_ANNOUNCEMENT: LoginAnnouncementContent = {
  title: 'Happy new month',
  body: 'Welcome to December — Merry Christmas in advance. Grab your social logs on Nexlogs and bag out this month.',
  ctaLabel: 'Browse marketplace',
  ctaHref: '/marketplace',
};

/**
 * Dec 1–6: tease the upcoming sale.
 * Dec 7–11: live sale from ₦1,000.
 * After Dec 11 (and any other time): original December greeting.
 */
export function getLoginAnnouncement(now: Date = new Date()): LoginAnnouncementContent {
  const month = now.getMonth(); // 0-based; 11 = December
  const day = now.getDate();

  if (month === 11 && day >= 7 && day <= 11) {
    return {
      title: 'Social Logs Sale is live',
      body: 'Get social logs from as low as ₦1,000 — now through December 11. Browse the marketplace and grab what you need.',
      ctaLabel: 'Shop now',
      ctaHref: '/marketplace',
    };
  }

  if (month === 11 && day < 7) {
    return {
      title: 'Special discount coming',
      body: 'A special Social Logs Sale is coming December 7 to 11. All social logs from as low as ₦1,000 — get ready on Nexlogs.',
      ctaLabel: 'Browse marketplace',
      ctaHref: '/marketplace',
    };
  }

  // After Dec 11 (and outside the sale window): original modal copy.
  return DEFAULT_DECEMBER_ANNOUNCEMENT;
}

/** @deprecated Prefer getLoginAnnouncement() — kept for any static imports. */
export const LOGIN_ANNOUNCEMENT = getLoginAnnouncement();
