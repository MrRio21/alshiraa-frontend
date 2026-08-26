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

interface ShipmentActivityTimelineProps {
  shipmentId: number
  compact?: boolean
  emphasized?: boolean
}

function actorName(item: {
  actor?: { name?: string | null } | null
  actor_id?: number | null
  metadata?: { actor_type?: string } | null
}): string {
  const named = item.actor?.name?.trim()
  if (named) return named
  if (item.metadata?.actor_type === 'system' || item.actor_id == null) return 'النظام'
  return 'مستخدم غير معروف'
}

export function ShipmentActivityTimeline({
  shipmentId,
  compact = false,
  emphasized = false,
}: ShipmentActivityTimelineProps) {
  const canView = useCanViewShipmentActivity()
  const { data, isLoading, isError, error, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useShipmentActivity(shipmentId, canView)
  const { data: citiesData } = useCities({ per_page: 200 })
  const cities = getPaginatedItems(citiesData)
  const cityNameById = new Map(
    cities.map((city) => [city.id, city.name_ar || city.name || city.name_en || String(city.id)])
  )

  if (!canView) return null
  if (axios.isAxiosError(error) && error.response?.status === 403) return null

  const items = data?.pages.flatMap((page) => page.data) ?? []

  return (
    <section
      id="shipment-activity"
      className={`card space-y-3 ${compact ? 'p-3' : 'p-4'} ${
        emphasized ? 'border-navy-200 ring-1 ring-navy-100' : ''
      }`}
    >
      <div>
        <h2 className={emphasized ? 'text-base font-bold text-slate-800' : 'text-sm font-semibold text-slate-800'}>
          سجل الشحنة
        </h2>
        <p className="text-xs text-slate-500">
          الأحدث أولاً — يعرض من غيّر كل حقل والقيمة السابقة والجديدة
        </p>
      </div>
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      ) : isError ? (
        <p className="text-sm text-slate-500">تعذر تحميل سجل الشحنة</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">لا توجد أحداث بعد</p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {items.map((item) => {
            let changes = formatActivityChanges(item.metadata?.changes, cityNameById)
            if (changes.length === 0) {
              changes = activityValueDiff(item.old_value, item.new_value, cityNameById)
            }
            const oldLabel = formatActivityScalar(item.old_value, item.field)
            const newLabel = formatActivityScalar(item.new_value, item.field)
            const isDoUpdate = item.event_type === 'delivery_order_updated'
            const actor = actorName(item)
            return (
              <li
                key={item.id}
                className={`py-2.5 ${isDoUpdate ? 'rounded-md bg-sky-50/70 px-2' : ''}`}
              >
                <p className="text-sm font-medium text-slate-800">{getEventTypeLabel(item.event_type)}</p>
                {changes.length > 0 ? (
                  <ul className="mt-1 space-y-0.5 text-sm text-slate-600">
                    {changes.map((change) => (
                      <li key={change.field}>
                        {change.label}: {change.oldValue} → {change.newValue}
                      </li>
                    ))}
                  </ul>
                ) : item.field && (oldLabel !== '—' || newLabel !== '—') ? (
                  <p className="mt-1 text-sm text-slate-600">
                    {activityFieldLabel(item.field)}: {oldLabel} → {newLabel}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-slate-500">
                  بواسطة: <span className="font-medium text-slate-700">{actor}</span>
                  {' · '}
                  التاريخ: {formatShipmentDate(item.created_at)}
                  {' · '}
                  الوقت: {formatShipmentTime(item.created_at)}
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
          {isFetchingNextPage ? <Loader2 className="h-4 w-4 animate-spin" /> : 'عرض المزيد'}
        </Button>
      )}
    </section>
  )
}
