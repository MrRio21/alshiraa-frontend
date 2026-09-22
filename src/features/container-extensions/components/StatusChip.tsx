import { cn } from '@/lib/utils'
import type { UrgencyTone } from '../utils/presentation'

const TONE_CLASS: Record<UrgencyTone, string> = {
  danger: 'bg-red-100 text-red-800 border-red-200',
  warning: 'bg-amber-100 text-amber-900 border-amber-200',
  info: 'bg-sky-100 text-sky-800 border-sky-200',
  success: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
}

export function StatusChip({
  label,
  tone = 'neutral',
  className,
}: {
  label: string
  tone?: UrgencyTone
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4',
        TONE_CLASS[tone],
        className
      )}
    >
      {label}
    </span>
  )
}
