import { cn } from '@/lib/utils'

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
      {label}
    </span>
  )
}
