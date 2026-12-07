import { Link } from 'react-router-dom'
import { ArrowLeft, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { YardOccupancy } from '../../hooks/useYardsOccupancy'
import { getYardDisplayName } from '../../types/yard.type'
import { OccupancyBar } from '../OccupancyBar'
import { SLOT_STATUS_FILL, SLOT_STATUS_SHORT_LABEL, occupancyPercent } from '../../utils/slotStatusStyle'
import { t } from '@/i18n/t'

/** Slots drawn in the mini map before collapsing into "+N". */
const MAX_SLOTS_SHOWN = 96

export function YardOccupancyCard({ data, cityName }: { data: YardOccupancy; cityName?: string | null }) {
  const { yard, slots, counts, totalCount, usableCount, occupiedCount } = data
  const percent = occupancyPercent(occupiedCount, usableCount)
  const shown = slots.slice(0, MAX_SLOTS_SHOWN)
  const hidden = slots.length - shown.length

  return (
    <div className={cn('card flex flex-col p-4 sm:p-5', !yard.is_active && 'opacity-75')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold text-slate-800">{getYardDisplayName(yard)}</h3>
            {!yard.is_active && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {t('غير نشط')}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="font-mono" dir="ltr">
              {yard.code}
            </span>
            {cityName && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {cityName}
              </span>
            )}
          </div>
        </div>
        <div className="text-end shrink-0">
          <p className="font-display text-2xl font-bold leading-none text-navy-700 tabular-nums">{percent}%</p>
          <p className="mt-1 text-[11px] text-slate-500">{t('إشغال')}</p>
        </div>
      </div>

      <OccupancyBar counts={counts} total={totalCount} className="mt-4" />

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {(['occupied', 'reserved', 'available'] as const).map((status) => (
          <div key={status} className="rounded-lg bg-navy-50/70 px-2 py-1.5">
            <dt className="flex items-center justify-center gap-1 text-[11px] text-slate-500">
              <span className={cn('h-2 w-2 rounded-sm', SLOT_STATUS_FILL[status])} />
              {t(SLOT_STATUS_SHORT_LABEL[status])}
            </dt>
            <dd className="mt-0.5 font-semibold text-slate-800 tabular-nums">{counts[status]}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex-1">
        {totalCount === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 py-4 text-center text-xs text-slate-400">
            {t('لم تُضف مواقع لهذه الساحة بعد')}
          </p>
        ) : (
          <div className="flex flex-wrap gap-1" aria-label={t('خريطة المواقع')}>
            {shown.map((slot) => (
              <span
                key={slot.id}
                title={`${slot.slot_code} — ${t(SLOT_STATUS_SHORT_LABEL[slot.status])}`}
                className={cn('h-3.5 w-3.5 rounded-[3px]', SLOT_STATUS_FILL[slot.status])}
              />
            ))}
            {hidden > 0 && (
              <span className="ms-1 self-center text-[11px] text-slate-500 tabular-nums" dir="ltr">
                +{hidden}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
        <span className="text-slate-500 tabular-nums">
          {totalCount} {t('موقع')}
          {yard.capacity ? ` · ${t('السعة')} ${yard.capacity}` : ''}
        </span>
        <Link
          to={`/yards/${yard.id}`}
          className="inline-flex items-center gap-1 font-medium text-navy-700 hover:underline"
        >
          {t('تفاصيل الساحة')}
          <ArrowLeft className="h-3.5 w-3.5 ltr:rotate-180" />
        </Link>
      </div>
    </div>
  )
}
