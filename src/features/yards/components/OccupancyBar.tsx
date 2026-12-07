import { cn } from '@/lib/utils'
import type { SlotStatusCounts } from '../hooks/useYardsOccupancy'
import { SLOT_STATUS_FILL, SLOT_STATUS_ORDER, SLOT_STATUS_SHORT_LABEL } from '../utils/slotStatusStyle'
import { t } from '@/i18n/t'

/**
 * Stacked bar of slot statuses. Segment widths are shares of all slots so the
 * bar always fills; an empty yard shows a plain track.
 */
export function OccupancyBar({
  counts,
  total,
  className,
}: {
  counts: SlotStatusCounts
  total: number
  className?: string
}) {
  const title = SLOT_STATUS_ORDER.filter((s) => counts[s] > 0)
    .map((s) => `${t(SLOT_STATUS_SHORT_LABEL[s])}: ${counts[s]}`)
    .join(' · ')

  return (
    <div
      className={cn('flex h-2 w-full overflow-hidden rounded-full bg-navy-100', className)}
      title={title || undefined}
      role="img"
      aria-label={title || t('لا توجد مواقع')}
    >
      {total > 0 &&
        SLOT_STATUS_ORDER.map((status) =>
          counts[status] > 0 ? (
            <span
              key={status}
              className={cn('h-full', SLOT_STATUS_FILL[status])}
              style={{ width: `${(counts[status] / total) * 100}%` }}
            />
          ) : null
        )}
    </div>
  )
}

export function SlotStatusLegend({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500', className)}>
      {SLOT_STATUS_ORDER.map((status) => (
        <span key={status} className="inline-flex items-center gap-1.5">
          <span className={cn('h-2.5 w-2.5 rounded-sm', SLOT_STATUS_FILL[status])} />
          {t(SLOT_STATUS_SHORT_LABEL[status])}
        </span>
      ))}
    </div>
  )
}
