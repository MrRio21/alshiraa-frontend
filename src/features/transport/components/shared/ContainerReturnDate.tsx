import { AlertTriangle, CalendarClock, Clock } from 'lucide-react'
import { getDateLocale } from '@/i18n/locale'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import {
  daysUntilReturn,
  parseCalendarDate,
  returnRemainingLabel,
  returnUrgency,
  type ReturnUrgency,
} from '../../utils/containerReturnUrgency'

interface ContainerReturnDateProps {
  /** Earliest return date of the containers not yet returned, YYYY-MM-DD. */
  date?: string | null
  /** Containers do not all share the same date. */
  mixed?: boolean
  className?: string
  /** For tests — defaults to the viewer's today. */
  today?: Date
}

const URGENCY_STYLES: Record<ReturnUrgency, string> = {
  overdue: 'rounded-md bg-red-50 px-1.5 py-0.5 font-semibold text-red-700 ring-1 ring-inset ring-red-200',
  due_soon: 'rounded-md bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800 ring-1 ring-inset ring-amber-200',
  normal: 'text-slate-700',
}

const URGENCY_ICONS = {
  overdue: AlertTriangle,
  due_soon: Clock,
  normal: CalendarClock,
} as const

/**
 * Container return deadline for transport tables — earliest date first.
 * Amber when 3 days or fewer are left, red once the date has passed.
 */
export function ContainerReturnDate({ date, mixed = false, className, today }: ContainerReturnDateProps) {
  if (!date) return <span className="text-[13px] text-slate-300">—</span>

  const parsed = parseCalendarDate(date)
  const daysLeft = daysUntilReturn(date, today)
  const urgency = returnUrgency(daysLeft)
  const Icon = URGENCY_ICONS[urgency]
  const formatted = parsed
    ? parsed.toLocaleDateString(getDateLocale(), { year: 'numeric', month: 'short', day: 'numeric' })
    : date

  return (
    <span
      className={cn('inline-flex flex-col items-start gap-0.5 leading-5', className)}
      title={mixed ? t('أقرب موعد — الحاويات لها مواعيد رجوع مختلفة') : undefined}
      data-urgency={urgency}
    >
      <span
        className={cn(
          'inline-flex items-center gap-1 whitespace-nowrap text-[13px] tabular-nums',
          URGENCY_STYLES[urgency]
        )}
      >
        <Icon className={cn('h-3.5 w-3.5', urgency === 'normal' && 'text-slate-400')} aria-hidden />
        {formatted}
      </span>
      {urgency !== 'normal' && daysLeft !== null ? (
        <span className={cn('text-[11px] font-medium', urgency === 'overdue' ? 'text-red-700' : 'text-amber-700')}>
          {returnRemainingLabel(daysLeft)}
        </span>
      ) : null}
      {mixed ? <span className="text-[11px] text-slate-500">{t('+ مواعيد أخرى')}</span> : null}
    </span>
  )
}
