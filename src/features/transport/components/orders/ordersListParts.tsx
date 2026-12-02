import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import { TRANSPORT_ORDER_PRIORITY_OPTIONS } from '../../constants/transportOrder.constants'
import { isUrgentPriority } from '../../utils/transportOrderPriority'

/** Only raised priorities get a badge: high in amber, urgent in red and larger. */
export function PriorityBadge({ priority }: { priority?: number | null }) {
  if (!priority) return null
  const label = TRANSPORT_ORDER_PRIORITY_OPTIONS.find((option) => option.value === priority)?.label
  if (!label) return null
  const urgent = isUrgentPriority(priority)
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded font-semibold',
        urgent
          ? 'bg-brand-red px-2 py-0.5 text-[12px] text-white'
          : 'bg-amber-100 px-1.5 py-px text-[10px] text-amber-800'
      )}
      data-testid="order-priority-badge"
    >
      {t(label)}
    </span>
  )
}

export function LtrText({
  children,
  className,
  title,
}: {
  children: string
  className?: string
  title?: string
}) {
  return (
    <span dir="ltr" className={cn('inline-block align-middle [unicode-bidi:isolate]', className)} title={title}>
      {children}
    </span>
  )
}

/** Reference numbers (order, B/L) share one quiet monospace style. */
export function ReferenceText({ value }: { value: string | null | undefined }) {
  if (!value) return <span className="text-[13px] text-slate-300">—</span>
  return (
    <LtrText className="max-w-[11rem] truncate font-mono text-[12px] text-slate-600" title={value}>
      {value}
    </LtrText>
  )
}

/** The container count as its own column; non-container cargo shows a dash. */
export function ContainerCountCell({ isContainerCargo, count }: { isContainerCargo: boolean; count: number }) {
  if (!isContainerCargo || count <= 0) {
    return (
      <span className="text-[13px] text-slate-300" data-testid="order-containers-count">
        —
      </span>
    )
  }
  return (
    <span
      className="inline-flex min-w-[1.75rem] items-center justify-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[13px] font-semibold tabular-nums text-slate-800"
      title={count === 1 ? t('1 حاوية') : `${count} ${t('حاويات')}`}
      data-testid="order-containers-count"
    >
      {count}
    </span>
  )
}
