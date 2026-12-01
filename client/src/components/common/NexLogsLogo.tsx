import { cn } from '@/lib/utils';
import { EMAIL_ICON_PATH, EMAIL_LOGO_PATH } from '@/lib/email-branding';
import {
  isChristmasLogoSeason,
  NEXLOGS_LOGO_CHRISTMAS_SRC,
} from '@/lib/seasonal-logo';

export const NEXLOGS_LOGO_SRC = EMAIL_LOGO_PATH;
export const NEXLOGS_ICON_SRC = EMAIL_ICON_PATH;

interface NexLogsLogoProps {
  variant?: 'full' | 'icon';
  className?: string;
  alt?: string;
  /** Force a season for previews/tests. Defaults to the current date. */
  now?: Date;
}

export function NexLogsLogo({
  variant = 'full',
  className,
  alt = 'NexLogs',
  now,
}: NexLogsLogoProps) {
  const useChristmas = variant === 'full' && isChristmasLogoSeason(now);
  const src =
    variant === 'icon'
      ? NEXLOGS_ICON_SRC
      : useChristmas
        ? NEXLOGS_LOGO_CHRISTMAS_SRC
        : NEXLOGS_LOGO_SRC;

  return (
    <img
      src={src}
      alt={alt}
      // Christmas PNG includes a hat; scale up slightly so the wordmark matches the original SVG size.
      className={cn(
        'w-auto shrink-0',
        useChristmas && 'origin-left scale-[1.22]',
        className,
      )}
      decoding="async"
    />
  );
}
