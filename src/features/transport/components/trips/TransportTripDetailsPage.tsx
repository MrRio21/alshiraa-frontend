import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import { useTransportTrip } from '../../hooks/useTransportTrips'
import { useTransportOrder } from '../../hooks/useTransportOrders'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import { TransportTripFleetAssignment } from './TransportTripFleetAssignment'
import { TransportTripManifestSection } from './TransportTripManifestSection'
import { TransportTripCargoSummary } from './TransportTripCargoSummary'
import { TransportTripIncompleteBanner } from './TransportTripIncompleteBanner'
import { TransportTripStatusBadge } from './TransportTripStatusBadge'
import { TransportTripActions } from './TransportTripActions'
import { TransportTripStatusHistory } from './TransportTripStatusHistory'
import { TransportTripExecutionAction } from './TransportTripExecutionAction'
import { TransportTripExecutionSnapshot } from './TransportTripExecutionSnapshot'
import { TransportTripExecutionTimeline } from './TransportTripExecutionTimeline'
import { TransportPodSection } from '../pod/TransportPodSection'
import { TransportPodSummaryCard } from '../pod/TransportPodSummaryCard'
import { TransportExpensesSection } from '../expenses/TransportExpensesSection'
import { useTransportPod, useTransportPods } from '../../hooks/useTransportPod'
import type { TransportTrip } from '../../types/transportTrip.type'
import {
  isPickupPort,
  isSeaContainerCargo,
  isSeaContainerTripIncomplete,
  isTripAssignmentEditable,
  isTripCargoMutable,
  isTripExecutionStarted,
  resolveTripExpectedDeparture,
} from '../../utils/transportTrip.helpers'
import { getTransportTripStatusLabel, TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { TRANSPORT_WORK_QUEUE_PERMISSIONS } from '../../constants/transportWorkQueue.constants'

const TABS = [
  { id: 'execution', label: 'التنفيذ' },
  { id: 'pod', label: 'إثبات التسليم' },
  { id: 'expenses', label: 'المصروفات' },
] as const

type TabId = (typeof TABS)[number]['id']

export function TransportTripDetailsPage() {
  const { id } = useParams()
  const tripId = id ? parseInt(id, 10) : 0
  const [tab, setTab] = useState<TabId>('execution')
  const [fleetDraft, setFleetDraft] = useState<{
    tripId: number
    driverId: number | null
    vehicleId: number | null
  } | null>(null)
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const { data: trip, isLoading } = useTransportTrip(tripId)
  const { data: order } = useTransportOrder(trip?.transport_order_id)
  const canShowShipment = hasPermission('shipments.show')
  const shipmentId = order?.shipment_id ?? trip?.transport_order?.shipment?.id
  const { data: shipment } = useShipment(canShowShipment ? shipmentId : undefined)
  const canShowWorkItem = hasPermission(TRANSPORT_WORK_QUEUE_PERMISSIONS.show)
  const workItemQuery = useTransportWorkQueueItem(canShowWorkItem ? shipmentId : undefined)

  const driverId =
    trip && fleetDraft?.tripId === trip.id ? fleetDraft.driverId : (trip?.driver_id ?? null)
  const vehicleId =
    trip && fleetDraft?.tripId === trip.id ? fleetDraft.vehicleId : (trip?.vehicle_id ?? null)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!trip) {
    return <div className="p-8 text-center text-slate-500">الرحلة غير موجودة</div>
  }

  const planningOrder = order ?? null
  const seaContainer = isSeaContainerCargo(shipment, planningOrder, workItemQuery.data)
  const incomplete = isSeaContainerTripIncomplete(trip, seaContainer)
  const cargoLocked = !isTripCargoMutable(trip.status)
  const executing = isTripExecutionStarted(trip.status)
  const cancelled = trip.status === 'cancelled'
  const completed = trip.status === 'completed'
  const showFleet = isTripAssignmentEditable(trip.status)
  const pickupIsPort = isPickupPort(trip)
  const transactionNumber =
    shipment?.transaction_number ||
    trip.transport_order?.shipment?.transaction_number ||
    planningOrder?.shipment?.transaction_number
  const expectedDepartureAt = resolveTripExpectedDeparture(
    trip,
    workItemQuery.data,
    workItemQuery.isSuccess
  )
  const statusLabel =
    trip.status_label || getTransportTripStatusLabel(trip.status, { pickupIsPort })

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/trips" className="hover:text-navy-700 transition-colors">
              الرحلات
            </Link>
            {trip.transport_order_id ? (
              <>
                <ChevronLeft className="h-4 w-4" />
                <Link
                  to={`/transport/orders/${trip.transport_order_id}`}
                  className="hover:text-navy-700 transition-colors"
                >
                  الأمر
                </Link>
              </>
            ) : null}
            <ChevronLeft className="h-4 w-4" />
            <span>تنفيذ الرحلة</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-800" dir="ltr">
              {trip.trip_number}
            </h1>
            <TransportTripStatusBadge status={trip.status} label={statusLabel} />
            {executing && !completed && (
              <span className="rounded-full bg-navy-100 px-2.5 py-0.5 text-xs font-medium text-navy-800">
                قيد التنفيذ
              </span>
            )}
            {cancelled && (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
                رحلة ملغاة
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-slate-600">
            رقم المعاملة
          </p>
          <p dir="ltr" className="font-mono text-2xl font-bold tracking-wide text-slate-900">
            {transactionNumber ?? '—'}
          </p>
        </div>

        <TransportTripActions trip={trip} />
      </div>

      {cancelled && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <p className="font-semibold">هذه الرحلة ملغاة ولا يمكن متابعة تنفيذها.</p>
          {trip.cancellation_reason || trip.notes ? (
            <p className="mt-1 text-red-800">{trip.cancellation_reason || trip.notes}</p>
          ) : null}
        </div>
      )}

      {completed && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          اكتملت هذه الرحلة.
        </div>
      )}

      <TransportTripIncompleteBanner visible={incomplete && !cancelled && !completed} />

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id
                ? 'border-navy-700 text-navy-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'execution' && (
        <div className="space-y-4">
          <TransportTripExecutionSnapshot
            trip={trip}
            order={planningOrder}
            seaContainer={seaContainer}
            expectedDepartureAt={expectedDepartureAt}
          />
          <Can permission={TRANSPORT_POD_PERMISSIONS.show}>
            <TripPodLifecycleSummary
              trip={trip}
              seaContainer={seaContainer}
              onOpenWorkspace={() => setTab('pod')}
            />
          </Can>
          <TransportTripExecutionAction
            key={`${trip.id}-${trip.status}`}
            trip={trip}
            seaContainer={seaContainer}
          />
          <TransportTripExecutionTimeline trip={trip} />
          <TransportTripStatusHistory trip={trip} enabled />
          {showFleet && (
            <TransportTripFleetAssignment
              trip={trip}
              driverId={driverId}
              vehicleId={vehicleId}
              onDriverChange={(id) =>
                setFleetDraft((prev) => ({
                  tripId: trip.id,
                  driverId: id,
                  vehicleId: prev?.tripId === trip.id ? prev.vehicleId : vehicleId,
                }))
              }
              onVehicleChange={(id) =>
                setFleetDraft((prev) => ({
                  tripId: trip.id,
                  driverId: prev?.tripId === trip.id ? prev.driverId : driverId,
                  vehicleId: id,
                }))
              }
            />
          )}
          {seaContainer ? (
            <Can
              permission={TRANSPORT_TRIP_PERMISSIONS.containersIndex}
              fallback={
                <TransportTripCargoSummary
                  trip={trip}
                  order={planningOrder}
                  seaContainer
                />
              }
            >
              <TransportTripManifestSection
                orderId={trip.transport_order_id}
                shipmentId={planningOrder?.shipment_id ?? trip.transport_order?.shipment?.id}
                tripId={trip.id}
                locked={cargoLocked}
                lockMessage={
                  cancelled
                    ? 'الرحلة ملغاة — بيان الحاويات للقراءة فقط'
                    : completed
                      ? 'اكتملت الرحلة — بيان الحاويات للقراءة فقط'
                      : 'الرحلة قيد التنفيذ — بيان الحاويات للقراءة فقط'
                }
              />
            </Can>
          ) : (
            <TransportTripCargoSummary trip={trip} order={planningOrder} seaContainer={false} />
          )}
        </div>
      )}

      {tab === 'pod' && (
        <Can
          permission={TRANSPORT_POD_PERMISSIONS.show}
          fallback={
            <div className="card p-6 text-sm text-slate-500">
              ليست لديك صلاحية عرض إثبات التسليم.
            </div>
          }
        >
          <TransportPodSection trip={trip} seaContainer={seaContainer} enabled />
        </Can>
      )}

      {tab === 'expenses' && (
        <Can
          permission="transport-expenses.index"
          fallback={
            <div className="card p-6 text-sm text-slate-500">
              ليست لديك صلاحية عرض مصروفات الرحلة.
            </div>
          }
        >
          <TransportExpensesSection
            tripId={trip.id}
            orderId={trip.transport_order_id}
            enabled
          />
        </Can>
      )}
    </div>
  )
}

function TripPodLifecycleSummary({
  trip,
  seaContainer,
  onOpenWorkspace,
}: {
  trip: TransportTrip
  seaContainer: boolean
  onOpenWorkspace: () => void
}) {
  const enabled = trip.status !== 'cancelled'
  const listQuery = useTransportPods(trip.id, enabled && seaContainer)
  const detailQuery = useTransportPod(trip.id, enabled && !seaContainer)
  return (
    <TransportPodSummaryCard
      trip={trip}
      pod={detailQuery.data}
      pods={listQuery.data}
      seaContainer={seaContainer}
      compact
      onOpenWorkspace={onOpenWorkspace}
    />
  )
}
