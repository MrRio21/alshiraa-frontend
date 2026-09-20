import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronDown, ChevronLeft, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import { useTransportTrip } from '../../hooks/useTransportTrips'
import { useTransportOrder } from '../../hooks/useTransportOrders'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import { TransportTripFleetAssignment } from './TransportTripFleetAssignment'
import { TransportTripManifestSection } from './TransportTripManifestSection'
import { TransportTripCargoSummary } from './TransportTripCargoSummary'
import { TransportTripStatusBadge } from './TransportTripStatusBadge'
import { TransportTripActions } from './TransportTripActions'
import { TransportTripStatusHistory } from './TransportTripStatusHistory'
import { TransportTripExecutionAction } from './TransportTripExecutionAction'
import { TransportTripExecutionSnapshot } from './TransportTripExecutionSnapshot'
import { TransportTripExecutionTimeline } from './TransportTripExecutionTimeline'
import { TransportPodSection } from '../pod/TransportPodSection'
import { TransportExpensesSection } from '../expenses/TransportExpensesSection'
import { useTransportPod, useTransportPods } from '../../hooks/useTransportPod'
import type { TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import {
  isPickupPort,
  isSeaContainerCargo,
  isSeaContainerTripIncomplete,
  isTripAssignmentEditable,
  isTripCargoMutable,
  resolveTripExpectedDeparture,
} from '../../utils/transportTrip.helpers'
import {
  isExternalMovement,
  isYardDestination,
  tripHasRequiredAssignment,
} from '../../utils/transportMovement.helpers'
import { isPodDraft, isPodFinalized } from '../../utils/transportPod.helpers'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import {
  getTransportTripStatusLabel,
  SEA_CONTAINER_EXECUTION_BLOCK_MESSAGE,
  TRANSPORT_TRIP_PERMISSIONS,
} from '../../constants/transportTrip.constants'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { TRANSPORT_WORK_QUEUE_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { HandShipmentToAccountsButton } from '@/features/shipments/components/workflow/HandShipmentToAccountsButton'
import { t } from '@/i18n/t'

const TABS = [
  { id: 'execution', label: 'التنفيذ' },
  { id: 'pod', label: 'إثبات التسليم' },
  { id: 'expenses', label: 'المصروفات' },
] as const

type TabId = (typeof TABS)[number]['id']

function TechId({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block font-mono [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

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
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!trip) {
    return <div className="p-8 text-center text-slate-500">{t('الرحلة غير موجودة')}</div>
  }

  const planningOrder = order ?? null
  const seaContainer = isSeaContainerCargo(shipment, planningOrder, workItemQuery.data)
  const incomplete = isSeaContainerTripIncomplete(trip, seaContainer)
  const cargoLocked = !isTripCargoMutable(trip.status)
  const cancelled = trip.status === 'cancelled'
  const completed = trip.status === 'completed'
  const yardMovement = isYardDestination(trip)
  const tabs = yardMovement ? TABS.filter((tabItem) => tabItem.id !== 'pod') : TABS
  const showFleet = isTripAssignmentEditable(trip.status) && !isExternalMovement(trip)
  const pickupIsPort = isPickupPort(trip)
  const assignmentMissing = !tripHasRequiredAssignment(trip)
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
  const clientName =
    planningOrder?.client?.name_ar?.trim() ||
    planningOrder?.client?.name?.trim() ||
    trip.transport_order?.client?.name_ar?.trim() ||
    trip.transport_order?.client?.name?.trim() ||
    null
  const orderNumber = planningOrder?.order_number || trip.transport_order?.order_number || null
  const orderId = planningOrder?.id ?? trip.transport_order_id
  const extrasOpen = incomplete || (showFleet && assignmentMissing)
  const fleetEditor = (
    <TransportTripFleetAssignment
      trip={trip}
      driverId={driverId}
      vehicleId={vehicleId}
      onDriverChange={(nextId) =>
        setFleetDraft((prev) => ({
          tripId: trip.id,
          driverId: nextId,
          vehicleId: prev?.tripId === trip.id ? prev.vehicleId : vehicleId,
        }))
      }
      onVehicleChange={(nextId) =>
        setFleetDraft((prev) => ({
          tripId: trip.id,
          driverId: prev?.tripId === trip.id ? prev.driverId : driverId,
          vehicleId: nextId,
        }))
      }
    />
  )

  return (
    <div className="space-y-3 animate-slide-up">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <nav className="mb-1.5 flex items-center gap-1.5 text-xs text-slate-500">
            <Link to="/transport/trips" className="hover:text-navy-700">
              
              {t('الرحلات')}
            </Link>
            {trip.transport_order_id ? (
              <>
                <ChevronLeft className="h-3.5 w-3.5" />
                <Link to={`/transport/orders/${trip.transport_order_id}`} className="hover:text-navy-700">
                  
                  {t('الأمر')}
                </Link>
              </>
            ) : null}
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>{t('تنفيذ الرحلة')}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-all text-xl font-bold leading-7 text-slate-900">
              <TechId>{trip.trip_number}</TechId>
            </h1>
            <TransportTripStatusBadge status={trip.status} label={statusLabel} />
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-slate-600">
            {transactionNumber ? (
              <span>
                <span className="text-[11px] text-slate-400">{t('المعاملة')} </span>
                <TechId className="font-semibold text-slate-900">{transactionNumber}</TechId>
              </span>
            ) : null}
            {clientName ? (
              <span>
                <span className="text-[11px] text-slate-400">{t('العميل')} </span>
                <span className="font-medium text-slate-800">{clientName}</span>
              </span>
            ) : null}
            {orderNumber ? (
              <span>
                <span className="text-[11px] text-slate-400">{t('الأمر')} </span>
                <Link
                  to={`/transport/orders/${orderId}`}
                  className="font-medium text-navy-700 hover:underline"
                >
                  <TechId>{orderNumber}</TechId>
                </Link>
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 self-start">
          <HandShipmentToAccountsButton
            shipmentId={shipmentId}
            currentStage={
              shipment?.current_stage ?? planningOrder?.shipment?.current_stage
            }
            orderStatus={planningOrder?.status}
          />
          <TransportTripActions trip={trip} />
        </div>
      </header>

      {cancelled && (trip.cancellation_reason || trip.notes) ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-800">
          {trip.cancellation_reason || trip.notes}
        </p>
      ) : null}

      <div className="inline-flex w-full flex-wrap gap-1 rounded-lg bg-slate-100 p-1 sm:w-auto">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
              tab === item.id
                ? 'bg-white text-navy-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t(item.label)}
          </button>
        ))}
      </div>

      {tab === 'execution' && (
        <div className="space-y-3">
          <TransportTripExecutionSnapshot
            trip={trip}
            order={planningOrder}
            seaContainer={seaContainer}
            expectedDepartureAt={expectedDepartureAt}
          />

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(16rem,1fr)]">
            <TransportTripExecutionAction
              key={`${trip.id}-${trip.status}`}
              trip={trip}
              seaContainer={seaContainer}
              shipmentId={shipmentId}
              shipmentStage={
                shipment?.current_stage ?? planningOrder?.shipment?.current_stage
              }
              orderStatus={planningOrder?.status}
            />
            <TripOperationalAside
              trip={trip}
              seaContainer={seaContainer}
              incomplete={incomplete && !cancelled && !completed}
              assignmentMissing={assignmentMissing && showFleet && !cancelled}
              onOpenPod={() => setTab('pod')}
              onOpenExpenses={() => setTab('expenses')}
            />
          </div>

          {showFleet && assignmentMissing ? fleetEditor : null}

          <TransportTripExecutionTimeline trip={trip} />

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <TransportTripStatusHistory trip={trip} enabled />
            <ExtraDetailsSection startOpen={extrasOpen}>
              {showFleet && !assignmentMissing ? fleetEditor : null}
              {seaContainer ? (
                  <Can
                    permission={TRANSPORT_TRIP_PERMISSIONS.containersIndex}
                    fallback={
                      <TransportTripCargoSummary trip={trip} order={planningOrder} seaContainer />
                    }
                  >
                    <TransportTripManifestSection
                      orderId={trip.transport_order_id}
                      shipmentId={planningOrder?.shipment_id ?? trip.transport_order?.shipment?.id}
                      tripId={trip.id}
                      locked={cargoLocked}
                      lockMessage={
                        cancelled
                          ? t('الرحلة ملغاة — بيان الحاويات للقراءة فقط')
                          : completed
                            ? t('اكتملت الرحلة — بيان الحاويات للقراءة فقط')
                            : t('الرحلة قيد التنفيذ — بيان الحاويات للقراءة فقط')
                      }
                    />
                  </Can>
                ) : (
                  <TransportTripCargoSummary trip={trip} order={planningOrder} seaContainer={false} />
                )}
                <TripSupportingMeta trip={trip} />
            </ExtraDetailsSection>
          </div>
        </div>
      )}

      {tab === 'pod' && !yardMovement && (
        <Can
          permission={TRANSPORT_POD_PERMISSIONS.show}
          fallback={
            <div className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-500">
              
              {t('ليست لديك صلاحية عرض إثبات التسليم.')}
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
            <div className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-500">
              
              {t('ليست لديك صلاحية عرض مصروفات الرحلة.')}
            </div>
          }
        >
          <TransportExpensesSection
            trip={trip}
            orderId={trip.transport_order_id}
            currencyCode={planningOrder?.currency_code ?? trip.currency_code}
            enabled
          />
        </Can>
      )}
    </div>
  )
}

function ExtraDetailsSection({
  startOpen,
  children,
}: {
  startOpen: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(startOpen)

  return (
    <details
      className="group rounded-lg border border-slate-200 bg-white"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-slate-500 marker:content-none [&::-webkit-details-marker]:hidden">
        
        {t('تفاصيل إضافية')}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </summary>
      <div className="space-y-3 border-t border-slate-100 px-3 py-2.5">{children}</div>
    </details>
  )
}

function TripOperationalAside({
  trip,
  seaContainer,
  incomplete,
  assignmentMissing,
  onOpenPod,
  onOpenExpenses,
}: {
  trip: TransportTrip
  seaContainer: boolean
  incomplete: boolean
  assignmentMissing: boolean
  onOpenPod: () => void
  onOpenExpenses: () => void
}) {
  return (
    <aside className="space-y-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
      {incomplete ? (
        <div className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
          <p className="font-medium">{SEA_CONTAINER_EXECUTION_BLOCK_MESSAGE}</p>
        </div>
      ) : null}
      {assignmentMissing ? (
        <p className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
          {isExternalMovement(trip)
            ? t('يجب تعيين شركة النقل قبل بدء التنفيذ.')
            : t('يجب تعيين سائق ومركبة قبل بدء التنفيذ.')}
        </p>
      ) : null}

      {!isYardDestination(trip) ? (
        <Can permission={TRANSPORT_POD_PERMISSIONS.show}>
          <TripPodLifecycleSummary trip={trip} seaContainer={seaContainer} onOpenWorkspace={onOpenPod} />
        </Can>
      ) : (
        <p className="text-xs text-slate-500">
          {t('هذه حركة ساحة وليست تسليماً للعميل.')}
        </p>
      )}

      <Can permission="transport-expenses.index">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
          <p className="text-[11px] text-slate-400">{t('المصروفات')}</p>
          <button
            type="button"
            onClick={onOpenExpenses}
            className="text-xs font-medium text-navy-700 hover:underline"
          >
            
            {t('فتح المصروفات')}
          </button>
        </div>
      </Can>
    </aside>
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
  const summary = seaContainer
    ? seaPodSummary(trip, listQuery.data)
    : generalPodSummary(detailQuery.data)

  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[11px] text-slate-400">{t('إثبات التسليم')}</p>
        <p className={`break-words text-sm font-semibold ${summary.tone}`}>{summary.text}</p>
      </div>
      <button
        type="button"
        onClick={onOpenWorkspace}
        className="shrink-0 text-xs font-medium text-navy-700 hover:underline"
      >
        
        {t('فتح إثبات التسليم')}
      </button>
    </div>
  )
}

function seaPodSummary(trip: TransportTrip, pods?: TransportPod[] | null): { text: string; tone: string } {
  const total = trip.containers_count ?? trip.containers?.length ?? 0
  const containerPods = (pods ?? []).filter((row) => row.shipment_container_id != null)
  const finalized = containerPods.filter(isPodFinalized).length
  if (total === 0) return { text: t('لا توجد حاويات'), tone: 'text-amber-800' }
  if (finalized === 0) return { text: t('POD غير مكتمل'), tone: 'text-amber-800' }
  return {
    text: `${finalized} / ${total} حاويات مكتملة`,
    tone: finalized === total ? 'text-emerald-800' : 'text-amber-800',
  }
}

function generalPodSummary(pod?: TransportPod | null): { text: string; tone: string } {
  if (!pod) return { text: t('POD غير مكتمل'), tone: 'text-amber-800' }
  if (isPodFinalized(pod)) return { text: t('مكتمل'), tone: 'text-emerald-800' }
  if (isPodDraft(pod)) return { text: t('مسودة — غير مكتمل'), tone: 'text-amber-800' }
  return { text: t('POD غير مكتمل'), tone: 'text-amber-800' }
}

function TripSupportingMeta({ trip }: { trip: TransportTrip }) {
  const rows = [
    { key: 'planned_start_at', label: t('موعد البدء المخطط'), value: trip.planned_start_at },
    { key: 'actual_start_at', label: t('البدء الفعلي'), value: trip.actual_start_at },
    {
      key: 'pickup_arrival',
      label: t('الوصول لموقع الاستلام'),
      value: trip.port_arrived_at || trip.actual_arrival_pickup_at,
    },
    { key: 'loaded_at', label: t('التحميل'), value: trip.loaded_at },
    { key: 'arrived_at', label: t('الوصول لموقع التسليم'), value: trip.arrived_at },
    { key: 'delivered_at', label: t('التسليم'), value: trip.delivered_at },
    { key: 'completed_at', label: t('اكتمال النقل'), value: trip.completed_at },
    { key: 'expected_return_at', label: t('العودة المتوقعة'), value: trip.expected_return_at },
  ].filter((row) => Boolean(row.value))

  const notes = trip.status === 'cancelled' ? null : trip.notes?.trim() || null

  if (rows.length === 0 && !notes) return null

  return (
    <div className="space-y-2">
      {rows.length > 0 ? (
        <dl className="grid grid-cols-1 gap-x-3 gap-y-1.5 sm:grid-cols-2">
          {rows.map((row) => {
            const stamp = formatTransportDateTime(row.value)
            if (!stamp || stamp === '—') return null
            return (
              <div key={row.key}>
                <dt className="text-[11px] text-slate-400">{t(row.label)}</dt>
                <dd className="text-xs font-medium text-slate-800" dir="ltr">
                  {stamp}
                </dd>
              </div>
            )
          })}
        </dl>
      ) : null}
      {notes ? (
        <div>
          <p className="text-[11px] text-slate-400">{t('ملاحظات')}</p>
          <p className="text-sm text-slate-700">{notes}</p>
        </div>
      ) : null}
    </div>
  )
}
