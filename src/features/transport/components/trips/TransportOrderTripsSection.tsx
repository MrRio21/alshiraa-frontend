import { Link } from 'react-router-dom'
import { Loader2, Plus } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import { useTransportOrderContainerProgress } from '../../hooks/useTransportOrders'
import { TransportTripStatusBadge } from './TransportTripStatusBadge'
import { TransportTripIncompleteBanner } from './TransportTripIncompleteBanner'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import {
  formatDriverLabel,
  formatVehicleLabel,
  isSeaContainerCargo,
  isSeaContainerTripIncomplete,
} from '../../utils/transportTrip.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { Shipment } from '@/features/shipments/types/shipment.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface TransportOrderTripsSectionProps {
  order: TransportOrder
  shipment?: Shipment | null
}

function tripContainers(
  trip: TransportTrip,
  progressContainers: {
    shipment_container_id: number
    container_number?: string | null
    trip?: { trip_id: number } | null
  }[]
): string[] {
  const fromTrip = (trip.containers ?? [])
    .map((container) => container.container_number)
    .filter((value): value is string => Boolean(value))
  if (fromTrip.length > 0) return fromTrip
  return progressContainers
    .filter((row) => row.trip?.trip_id === trip.id)
    .map((row) => row.container_number)
    .filter((value): value is string => Boolean(value))
}

export function TransportOrderTripsSection({ order, shipment }: TransportOrderTripsSectionProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canIndex = hasPermission(TRANSPORT_TRIP_PERMISSIONS.index)
  const canCreate = hasPermission(TRANSPORT_TRIP_PERMISSIONS.store)
  const seaContainer = isSeaContainerCargo(shipment, order)
  const canCreateForStatus =
    order.status === 'ready' || order.status === 'assigned' || order.status === 'in_progress'

  const tripsQuery = useTransportTrips(
    { transport_order_id: order.id, per_page: 50, sort_by: 'created_at', sort_dir: 'desc' },
    canIndex && order.id > 0
  )
  const trips = getPaginatedItems(tripsQuery.data)
  const { data: progress } = useTransportOrderContainerProgress(
    order.id,
    seaContainer && hasPermission('transport-order-container-progress.show')
  )

  if (!canIndex) {
    return (
      <div className="rounded-xl border border-slate-200/70 bg-white p-5 text-sm text-slate-500">
        
        {t('ليست لديك صلاحية عرض الرحلات.')}
      </div>
    )
  }

  if (tripsQuery.isLoading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (tripsQuery.isError) {
    return (
      <div className="rounded-xl border border-slate-200/70 bg-white p-5 text-sm text-red-600">
        
        {t('تعذر تحميل الرحلات —')} {getErrorMessage(tripsQuery.error)}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{trips.length}  {t('رحلة')}</p>
        <div className="flex flex-wrap items-center gap-3">
          {seaContainer ? (
            <Link
              to={transportContainerWorkspacePath(order.id)}
              className="text-sm text-navy-700 hover:underline"
            >
              
              {t('فتح تشغيل الحاويات')}
            </Link>
          ) : null}
          <Can permission={TRANSPORT_TRIP_PERMISSIONS.store}>
            {canCreateForStatus && !seaContainer ? (
              <Link to={`/transport/orders/${order.id}/trips/create`}>
                <Button size="sm" variant="outline">
                  <Plus className="ms-1.5 h-3.5 w-3.5" />
                  
                  {t('رحلة جديدة')}
                </Button>
              </Link>
            ) : null}
          </Can>
        </div>
      </div>

      {trips.length === 0 ? (
        <div className="rounded-xl border border-slate-200/70 bg-white px-5 py-10 text-center">
          <p className="font-medium text-slate-600">{t('لا توجد رحلات لهذا الأمر')}</p>
          {seaContainer ? (
            <p className="mt-1 text-sm text-slate-400">{t('شغّل الحاويات من شاشة تشغيل الحاويات')}</p>
          ) : (
            <p className="mt-1 text-sm text-slate-400">{t('أنشئ رحلة لتخطيط السائق والمركبة')}</p>
          )}
          {seaContainer ? (
            <Link
              to={transportContainerWorkspacePath(order.id)}
              className="mt-3 inline-block text-sm text-navy-700 hover:underline"
            >
              
              {t('فتح تشغيل الحاويات')}
            </Link>
          ) : (
            canCreate &&
            canCreateForStatus && (
              <Link to={`/transport/orders/${order.id}/trips/create`} className="mt-4 inline-block">
                <Button size="sm" variant="outline">
                  
                  {t('إنشاء رحلة')}
                </Button>
              </Link>
            )
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-xs text-slate-500">
                <th className="px-3 py-2.5 text-start font-medium">{t('رقم الرحلة')}</th>
                <th className="px-3 py-2.5 text-start font-medium">
                  {seaContainer ? t('الحاوية') : t('الوحدة')}
                </th>
                <th className="px-3 py-2.5 text-start font-medium">{t('السائق')}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t('المركبة')}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t('الحالة')}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t('تفاصيل')}</th>
              </tr>
            </thead>
            <tbody>
              {trips.map((trip) => {
                const numbers = tripContainers(trip, progress?.containers ?? [])
                const incomplete = isSeaContainerTripIncomplete(trip, seaContainer)
                return (
                  <tr key={trip.id} className="border-t border-slate-100 align-top">
                    <td className="px-3 py-2.5 font-mono font-semibold text-navy-800" dir="ltr">
                      {trip.trip_number}
                      {incomplete ? (
                        <div className="mt-1">
                          <TransportTripIncompleteBanner visible />
                        </div>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-slate-800">
                      {seaContainer ? (
                        numbers.length > 0 ? (
                          <span className="font-mono" dir="ltr">
                            {numbers.join(' · ')}
                          </span>
                        ) : (
                          <span className="text-amber-700">—</span>
                        )
                      ) : (
                        t('بضاعة الأمر')
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-800">
                      {trip.driver
                        ? formatDriverLabel({
                            driver_code: trip.driver.driver_code,
                            name: trip.driver.name_ar ?? trip.driver.name,
                            phone: trip.driver.phone,
                          })
                        : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-slate-800" dir="ltr">
                      {trip.vehicle
                        ? formatVehicleLabel({
                            vehicle_code: trip.vehicle.vehicle_code,
                            plate_number: trip.vehicle.plate_number,
                          })
                        : '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <TransportTripStatusBadge status={trip.status} label={trip.status_label} />
                    </td>
                    <td className="px-3 py-2.5">
                      <Link
                        to={`/transport/trips/${trip.id}`}
                        className="text-navy-700 hover:underline"
                      >
                        
                        {t('تفاصيل')}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
