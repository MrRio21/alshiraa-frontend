import axios from 'axios'
import { Loader2 } from 'lucide-react'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useCities } from '@/features/cities/hooks/useCities'
import { getEventTypeLabel } from '@/lib/eventLabels'
import { formatShipmentDate, formatShipmentTime } from '../../utils/shipmentTableConstants'
import { activityFieldLabel } from '../../utils/followUpLabels'
import {
  activityValueDiff,
  formatActivityChanges,
  formatActivityScalar,
} from '../../utils/activityValue'
import { useCanViewShipmentActivity, useShipmentActivity } from '../../hooks/useShipmentActivity'
import { Button } from '@/components/ui/button'
import type { ShipmentActivityLog } from '../../types/activity.type'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

interface ShipmentActivityTimelineProps {
  shipmentId: number
  compact?: boolean
  emphasized?: boolean
  variant?: 'card' | 'sidebar'
}

function actorName(item: {
  actor?: { name?: string | null } | null
  actor_id?: number | null
  metadata?: { actor_type?: string } | null
}): string {
  const named = item.actor?.name?.trim()
  if (named) return named
  if (item.metadata?.actor_type === 'system' || item.actor_id == null) return t('النظام')
  return t('مستخدم غير معروف')
}

function useActivityItems(shipmentId: number) {
  const canView = useCanViewShipmentActivity()
  const query = useShipmentActivity(shipmentId, canView)
  const { data: citiesData } = useCities({ per_page: 200 })
  const cities = getPaginatedItems(citiesData)
  const cityNameById = new Map(
    cities.map((city) => [city.id, city.name_ar || city.name || city.name_en || String(city.id)])
  )
  const items = query.data?.pages.flatMap((page) => page.data) ?? []
  return { canView, cityNameById, items, ...query }
}

function activityDisplay(
  item: ShipmentActivityLog,
  cityNameById: Map<number, string>
) {
  let changes = formatActivityChanges(item.metadata?.changes, cityNameById)
  if (changes.length === 0) {
    changes = activityValueDiff(item.old_value, item.new_value, cityNameById)
  }
  const oldLabel = formatActivityScalar(item.old_value, item.field)
  const newLabel = formatActivityScalar(item.new_value, item.field)
  return {
    changes,
    oldLabel,
    newLabel,
    isDoUpdate: item.event_type === 'delivery_order_updated',
    actor: actorName(item),
    title: getEventTypeLabel(item.event_type),
  }
}

export function ShipmentActivityTimeline({
  shipmentId,
  compact = false,
  emphasized = false,
  variant = 'card',
}: ShipmentActivityTimelineProps) {
  const {
    canView,
    cityNameById,
    items,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useActivityItems(shipmentId)

  if (!canView || (axios.isAxiosError(error) && error.response?.status === 403)) {
    if (variant === 'sidebar') {
      return <p className="text-sm text-slate-500">{t('ليست لديك صلاحية عرض سجل النشاط.')}</p>
    }
    return null
  }

  const body = (
    <>
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      ) : isError ? (
        <p className="text-sm text-slate-500">{t('تعذر تحميل سجل الشحنة')}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">{t('لا توجد أحداث بعد')}</p>
      ) : variant === 'sidebar' ? (
        <ol className="relative space-y-0">
          {items.map((item, index) => {
            const display = activityDisplay(item, cityNameById)
            const isLast = index === items.length - 1
            return (
              <li key={item.id} className="relative pe-5">
                {!isLast ? (
                  <span
                    className="absolute top-3 bottom-0 right-[5px] w-px bg-slate-200"
                    aria-hidden
                  />
                ) : null}
                <span
                  className={cn(
                    'absolute right-0 top-2 h-2.5 w-2.5 rounded-full border-2 border-white',
                    display.isDoUpdate ? 'bg-sky-500' : 'bg-navy-600'
                  )}
                  aria-hidden
                />
                <div
                  className={cn(
                    'mb-1.5 rounded-lg px-2.5 py-1.5',
                    display.isDoUpdate ? 'bg-sky-50/80' : 'bg-slate-50/80'
                  )}
                >
                  <p className="text-xs font-semibold leading-snug text-slate-800">
                    {display.title}
                  </p>
                  {display.changes.length > 0 ? (
                    <ul className="mt-1 space-y-0.5 text-[11px] leading-relaxed text-slate-600">
                      {display.changes.map((change) => (
                        <li key={change.field}>
                          <span className="text-slate-500">{t(change.label)}:</span>{' '}
                          <span className="text-slate-400">{change.oldValue}</span>
                          {' → '}
                          <span className="font-medium text-slate-700">{change.newValue}</span>
                        </li>
                      ))}
                    </ul>
                  ) : item.field && (display.oldLabel !== '—' || display.newLabel !== '—') ? (
                    <p className="mt-1 text-[11px] text-slate-600">
                      <span className="text-slate-500">{activityFieldLabel(item.field)}:</span>{' '}
                      <span className="text-slate-400">{display.oldLabel}</span>
                      {' → '}
                      <span className="font-medium text-slate-700">{display.newLabel}</span>
                    </p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-slate-400">
                    <span className="font-medium text-slate-600">{display.actor}</span>
                    {' · '}
                    {formatShipmentDate(item.created_at)}
                    {' · '}
                    {formatShipmentTime(item.created_at)}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>
      ) : (
        <ol className="divide-y divide-slate-100">
          {items.map((item) => {
            const display = activityDisplay(item, cityNameById)
            return (
              <li
                key={item.id}
                className={`py-2.5 ${display.isDoUpdate ? 'rounded-md bg-sky-50/70 px-2' : ''}`}
              >
                <p className="text-sm font-medium text-slate-800">{display.title}</p>
                {display.changes.length > 0 ? (
                  <ul className="mt-1 space-y-0.5 text-sm text-slate-600">
                    {display.changes.map((change) => (
                      <li key={change.field}>
                        {t(change.label)}: {change.oldValue} → {change.newValue}
                      </li>
                    ))}
                  </ul>
                ) : item.field && (display.oldLabel !== '—' || display.newLabel !== '—') ? (
                  <p className="mt-1 text-sm text-slate-600">
                    {activityFieldLabel(item.field)}: {display.oldLabel} → {display.newLabel}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-slate-500">
                  
                  {t('بواسطة:')} <span className="font-medium text-slate-700">{display.actor}</span>
                  {' · '}
                  
                  {t('التاريخ:')} {formatShipmentDate(item.created_at)}
                  {' · '}
                  
                  {t('الوقت:')} {formatShipmentTime(item.created_at)}
                </p>
              </li>
            )
          })}
        </ol>
      )}
      {hasNextPage && (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        >
          {isFetchingNextPage ? <Loader2 className="h-4 w-4 animate-spin" /> : t('عرض المزيد')}
        </Button>
      )}
    </>
  )

  if (variant === 'sidebar') {
    return (
      <div id="shipment-activity" className="space-y-3">
        {body}
      </div>
    )
  }

  return (
    <section
      id="shipment-activity"
      className={`card space-y-3 ${compact ? 'p-3' : 'p-4'} ${
        emphasized ? 'border-navy-200 ring-1 ring-navy-100' : ''
      }`}
    >
      <div>
        <h2 className={emphasized ? 'text-base font-bold text-slate-800' : 'text-sm font-semibold text-slate-800'}>
          
          {t('سجل الشحنة')}
        </h2>
        <p className="text-xs text-slate-500">
          
          {t('الأحدث أولاً — يعرض من غيّر كل حقل والقيمة السابقة والجديدة')}
        </p>
      </div>
      {body}
    </section>
  )
}
