import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, ChevronDown, ChevronLeft, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/transport/hooks/useShipments'
import { useTransportTrip } from '../../hooks/useTransportTrips'
import { useTransportOrder } from '../../hooks/useTransportOrders'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import { TransportTripFleetAssignment } from './TransportTripFleetAssignment'
import { TransportTripManifestSection } from './TransportTripManifestSection'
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
import {
  getTransportTripStatusLabel,
  SEA_CONTAINER_EXECUTION_BLOCK_MESSAGE,
  TRANSPORT_TRIP_PERMISSIONS,
} from '../../constants/transportTrip.constants'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import { TRANSPORT_WORK_QUEUE_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { HandShipmentToAccountsButton } from '@/features/transport/components/workflow/HandShipmentToAccountsButton'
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
  const notes = cancelled ? null : trip.notes?.trim() || null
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
                <ChevronLeft className="h-3.5 w-3.5 ltr:rotate-180" />
                <Link to={`/transport/orders/${trip.transport_order_id}`} className="hover:text-navy-700">
                  
                  {t('الأمر')}
                </Link>
              </>
            ) : null}
            <ChevronLeft className="h-3.5 w-3.5 ltr:rotate-180" />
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
            orderId={trip.transport_order_id}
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
          {/* 1. Where the trip stands */}
          <TransportTripExecutionTimeline trip={trip} />

          <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
            {/* 2. Main column: what to do next, then the trip facts */}
            <div className="min-w-0 space-y-3">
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

              <TripBlockers
                trip={trip}
                incomplete={incomplete && !cancelled && !completed}
                assignmentMissing={assignmentMissing && showFleet && !cancelled}
              />

              {showFleet && assignmentMissing ? fleetEditor : null}

              <TransportTripExecutionSnapshot
                trip={trip}
                order={planningOrder}
                seaContainer={seaContainer}
                expectedDepartureAt={expectedDepartureAt}
              />

              {notes ? (
                <section className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                  <h2 className="text-[12.5px] font-semibold text-slate-700">{t('ملاحظات')}</h2>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{notes}</p>
                </section>
              ) : null}

              {showFleet && !assignmentMissing ? (
                <CollapsibleSection title={t('تعديل السائق والمركبة')}>{fleetEditor}</CollapsibleSection>
              ) : null}
            </div>

            {/* 3. Side column: delivery proof, expenses, activity */}
            <aside className="min-w-0 space-y-3">
              <TripOperationalAside
                trip={trip}
                seaContainer={seaContainer}
                onOpenPod={() => setTab('pod')}
                onOpenExpenses={() => setTab('expenses')}
              />
              <TransportTripStatusHistory trip={trip} enabled />
            </aside>
          </div>

          {/* 4. Container manifest (editing / read-only) */}
          {seaContainer ? (
            <Can permission={TRANSPORT_TRIP_PERMISSIONS.containersIndex}>
              <CollapsibleSection title={t('بيان الحاويات')} startOpen={incomplete && !cargoLocked}>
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
              </CollapsibleSection>
            </Can>
          ) : null}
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

function CollapsibleSection({
  title,
  startOpen = false,
  children,
}: {
  title: string
  startOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(startOpen)

  return (
    <details
      className="rounded-lg border border-slate-200 bg-white"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-[12.5px] font-semibold text-slate-700 marker:content-none hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </summary>
      <div className="space-y-3 border-t border-slate-100 px-3 py-3">{children}</div>
    </details>
  )
}

/** Things that block the next execution step — shown right under the action. */
function TripBlockers({
  trip,
  incomplete,
  assignmentMissing,
}: {
  trip: TransportTrip
  incomplete: boolean
  assignmentMissing: boolean
}) {
  if (!incomplete && !assignmentMissing) return null
  return (
    <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900">
      {incomplete ? (
        <p className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
          <span className="font-medium">{SEA_CONTAINER_EXECUTION_BLOCK_MESSAGE}</span>
        </p>
      ) : null}
      {assignmentMissing ? (
        <p className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
          <span className="font-medium">
            {isExternalMovement(trip)
              ? t('يجب تعيين شركة النقل قبل بدء التنفيذ.')
              : t('يجب تعيين سائق ومركبة قبل بدء التنفيذ.')}
          </span>
        </p>
      ) : null}
    </div>
  )
}

function TripOperationalAside({
  trip,
  seaContainer,
  onOpenPod,
  onOpenExpenses,
}: {
  trip: TransportTrip
  seaContainer: boolean
  onOpenPod: () => void
  onOpenExpenses: () => void
}) {
  return (
    <section className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
      <div className="px-3 py-2.5">
        {!isYardDestination(trip) ? (
          <Can
            permission={TRANSPORT_POD_PERMISSIONS.show}
            fallback={<p className="text-xs text-slate-500">{t('ليست لديك صلاحية عرض إثبات التسليم.')}</p>}
          >
            <TripPodLifecycleSummary trip={trip} seaContainer={seaContainer} onOpenWorkspace={onOpenPod} />
          </Can>
        ) : (
          <div>
            <p className="text-[12px] text-slate-500">{t('إثبات التسليم')}</p>
            <p className="mt-0.5 text-[13px] text-slate-600">{t('هذه حركة ساحة وليست تسليماً للعميل.')}</p>
          </div>
        )}
      </div>

      <Can permission="transport-expenses.index">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <p className="text-[12px] text-slate-500">{t('المصروفات')}</p>
          <button
            type="button"
            onClick={onOpenExpenses}
            className="text-xs font-semibold text-navy-700 hover:underline"
          >
            {t('فتح المصروفات')}
          </button>
        </div>
      </Can>
    </section>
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
