import { cn } from '@/lib/utils';
import { EMAIL_ICON_PATH, EMAIL_LOGO_SVG_PATH } from '@/lib/email-branding';
import {
  isChristmasLogoSeason,
  NEXLOGS_LOGO_CHRISTMAS_SRC,
} from '@/lib/seasonal-logo';

/** Site wordmark stays SVG; email uses PNG via email-branding. */
export const NEXLOGS_LOGO_SRC = EMAIL_LOGO_SVG_PATH;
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
      className={cn(
        'w-auto shrink-0',
        className,
        // Christmas PNG needs a larger mobile height so the wordmark matches the original SVG.
        // Place after `className` so these win over header `h-7` / `h-8` utilities.
        useChristmas && '!h-11 sm:!h-12',
      )}
      decoding="async"
    />
  );
}
