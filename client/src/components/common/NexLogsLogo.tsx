import { cn } from '@/lib/utils';
import { EMAIL_ICON_PATH, EMAIL_LOGO_SVG_PATH } from '@/lib/email-branding';
import {
  isChristmasLogoSeason,
  NEXLOGS_LOGO_CHRISTMAS_DARK_SRC,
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

  if (variant === 'icon') {
    return (
      <img
        src={NEXLOGS_ICON_SRC}
        alt={alt}
        className={cn('w-auto shrink-0', className)}
        decoding="async"
      />
    );
  }

  if (useChristmas) {
    const christmasClass = cn(
      'w-auto shrink-0 bg-transparent',
      className,
      // Preserve the original holiday PNG look/size across site + admin.
      '!h-11 sm:!h-12',
    );
    return (
      <>
        <img
          src={NEXLOGS_LOGO_CHRISTMAS_SRC}
          alt={alt}
          className={cn(christmasClass, 'dark:hidden')}
          decoding="async"
        />
        <img
          src={NEXLOGS_LOGO_CHRISTMAS_DARK_SRC}
          alt={alt}
          className={cn(christmasClass, 'hidden dark:block')}
          decoding="async"
        />
      </>
    );
  }

  return (
    <img
      src={NEXLOGS_LOGO_SRC}
      alt={alt}
      className={cn('w-auto shrink-0 bg-transparent', className)}
      decoding="async"
    />
  );
}
