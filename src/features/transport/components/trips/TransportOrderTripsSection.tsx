import { Link } from 'react-router-dom'
import { Loader2, Plus, Route } from 'lucide-react'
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
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { Shipment } from '@/features/shipments/types/shipment.type'
import type { TransportTrip } from '../../types/transportTrip.type'

interface TransportOrderTripsSectionProps {
  order: TransportOrder
  shipment?: Shipment | null
}

function tripContainers(
  trip: TransportTrip,
  progressContainers: { shipment_container_id: number; container_number?: string | null; trip?: { trip_id: number } | null }[]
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
      <div className="card p-6 text-sm text-slate-500">ليست لديك صلاحية عرض الرحلات.</div>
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
      <div className="card p-6 text-sm text-red-600">
        تعذر تحميل الرحلات — {getErrorMessage(tripsQuery.error)}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-800">رحلات الأمر</h2>
          <p className="text-xs text-slate-500">
            أمر واحد يمكن أن يحمل عدة رحلات متزامنة — {trips.length} رحلة
          </p>
        </div>
        <Can permission={TRANSPORT_TRIP_PERMISSIONS.store}>
          {canCreateForStatus && !seaContainer && (
            <Link to={`/transport/orders/${order.id}/trips/create`}>
              <Button>
                <Plus className="h-4 w-4 ml-2" />
                رحلة جديدة
              </Button>
            </Link>
          )}
        </Can>
        {seaContainer && (
          <Link to={transportContainerWorkspacePath(order.id)} className="btn-primary btn-sm">
            تشغيل الشحنة
          </Link>
        )}
      </div>

      {trips.length === 0 ? (
        <div className="card flex flex-col items-center py-12 text-center">
          <Route className="mb-3 h-8 w-8 text-slate-300" />
          <p className="font-medium text-slate-600">لا توجد رحلات لهذا الأمر</p>
          {seaContainer ? (
            <p className="mt-1 text-sm text-slate-400">شغّل الحاويات من شاشة تشغيل الشحنة</p>
          ) : (
            <p className="mt-1 text-sm text-slate-400">أنشئ رحلة لتخطيط السائق والمركبة</p>
          )}
          {seaContainer ? (
            <Link to={transportContainerWorkspacePath(order.id)} className="mt-4">
              <Button size="sm">تشغيل الشحنة</Button>
            </Link>
          ) : (
            canCreate &&
            canCreateForStatus && (
              <Link to={`/transport/orders/${order.id}/trips/create`} className="mt-4">
                <Button size="sm">إنشاء رحلة</Button>
              </Link>
            )
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {trips.map((trip) => {
            const numbers = tripContainers(trip, progress?.containers ?? [])
            const incomplete = isSeaContainerTripIncomplete(trip, seaContainer)
            return (
              <Link
                key={trip.id}
                to={`/transport/trips/${trip.id}`}
                className="card block p-4 transition-shadow hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-base font-bold text-navy-800" dir="ltr">
                      {trip.trip_number}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatTransportDateTime(trip.planned_start_at)}
                    </p>
                  </div>
                  <TransportTripStatusBadge status={trip.status} label={trip.status_label} />
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] text-slate-400">السائق</p>
                    <p className="text-slate-800">
                      {trip.driver
                        ? formatDriverLabel({
                            driver_code: trip.driver.driver_code,
                            name: trip.driver.name_ar ?? trip.driver.name,
                            phone: trip.driver.phone,
                          })
                        : 'غير معيّن'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">المركبة</p>
                    <p className="text-slate-800" dir="ltr">
                      {trip.vehicle
                        ? formatVehicleLabel({
                            vehicle_code: trip.vehicle.vehicle_code,
                            plate_number: trip.vehicle.plate_number,
                          })
                        : 'غير معيّنة'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">
                      {seaContainer ? 'الحاويات' : 'البضاعة'}
                    </p>
                    {seaContainer ? (
                      numbers.length > 0 ? (
                        <p className="font-mono text-slate-800" dir="ltr">
                          {numbers.join(' · ')}
                        </p>
                      ) : (
                        <p className="text-amber-700">بدون حاويات</p>
                      )
                    ) : (
                      <p className="text-slate-800">بضاعة الأمر</p>
                    )}
                  </div>
                </div>
                {incomplete && (
                  <div className="mt-3">
                    <TransportTripIncompleteBanner visible />
                  </div>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
