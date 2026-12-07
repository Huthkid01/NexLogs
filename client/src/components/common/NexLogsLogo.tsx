import { cn } from '@/lib/utils';
import { EMAIL_ICON_PATH, EMAIL_LOGO_SVG_PATH } from '@/lib/email-branding';

/** Site wordmark stays SVG; email uses PNG via email-branding. */
export const NEXLOGS_LOGO_SRC = EMAIL_LOGO_SVG_PATH;
export const NEXLOGS_LOGO_DARK_SRC = '/images/nexlogs-logo-dark.svg';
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
  now: _now,
}: NexLogsLogoProps) {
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

  return (
    <>
      <img
        src={NEXLOGS_LOGO_SRC}
        alt={alt}
        className={cn('w-auto shrink-0 dark:hidden', className)}
        decoding="async"
      />
      <img
        src={NEXLOGS_LOGO_DARK_SRC}
        alt={alt}
        className={cn('hidden w-auto shrink-0 dark:block', className)}
        decoding="async"
      />
    </>
  );
}
