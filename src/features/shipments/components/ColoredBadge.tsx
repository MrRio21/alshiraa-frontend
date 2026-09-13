import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

interface ColoredBadgeProps {
  bg: string
  text: string
  label: string
}

export function ColoredBadge({ bg, text, label }: ColoredBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center rounded-full px-2.5 py-0.5 text-xs font-medium break-words',
        bg,
        text
      )}
    >
      {t(label)}
    </span>
  )
}
