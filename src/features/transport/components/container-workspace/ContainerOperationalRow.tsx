import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Truck } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { cn } from '@/lib/utils'
import {
  TRANSPORT_ORDER_CONTAINER_PERMISSIONS,
} from '../../constants/transportOrder.constants'
import {
  TRANSPORT_TRIP_PERMISSIONS,
  TRIP_MISSING_DELIVERY_PROOF_WARNING,
} from '../../constants/transportTrip.constants'
import { TRANSPORT_POD_PERMISSIONS } from '../../constants/transportPod.constants'
import {
  buildWorkspaceTrip,
  containerNumberLabel,
  containerSizeTypeLabel,
  getContainerOperationalStatusLabel,
  getContainerOperationalTone,
  resolveContainerPrimaryAction,
  transportContainerDispatchPath,
  workspaceCurrentMovementLabel,
  workspaceTripHasFleet,
  type ContainerOperationalTone,
  type ContainerWorkspaceRow,
} from '../../utils/containerWorkspace.helpers'
import { isTripAssignmentEditable } from '../../utils/transportTrip.helpers'
import { isPodFinalized } from '../../utils/transportPod.helpers'
import {
  canEditContainerPlanning,
  containerPlanningSourceLabel,
  formatContainerDestination,
  formatContainerReceiver,
} from '../../utils/transportOrderContainer.helpers'
import {
  getContainerDispatchBlockReason,
  isExternalMovement,
  isLegacyRentedMovement,
  isYardDestination,
} from '../../utils/transportMovement.helpers'
import { ContainerExecutionControl } from './ContainerExecutionControl'
import { ContainerMovementHistory } from './ContainerMovementHistory'
import type { TransportPod } from '../../types/transportPod.type'
import { ContainerPodCell } from './ContainerPodCell'
import { EmptyReturnTripDialog } from '../empty-returns/EmptyReturnTripDialog'
import { EmptyReturnConfirmDialog } from '../empty-returns/EmptyReturnConfirmDialog'
import { TRANSPORT_EMPTY_RETURN_PERMISSIONS } from '../../hooks/useTransportEmptyReturns'
import type { TransportEmptyReturnRow } from '../../types/transportEmptyReturn.type'
import { t } from '@/i18n/t'

interface ContainerOperationalRowProps {
  orderId: number
  orderStatus?: string | null
  row: ContainerWorkspaceRow
  pod: TransportPod | null
  currencyCode?: string | null
  canUpdateContainer: boolean
  onAssign: () => void
  onOpenPod: () => void
  onEditPlanning: () => void
}

const TONE_BADGE: Record<ContainerOperationalTone, 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'> = {
  unplanned: 'warning',
  planned: 'navy',
  heading: 'navy',
  transit: 'warning',
  at_yard: 'info',
  delivered: 'success',
  completed: 'success',
  cancelled: 'danger',
}

const TONE_CARD: Record<ContainerOperationalTone, string> = {
  unplanned: 'border-s-amber-400 bg-amber-50/40',
  planned: 'border-s-navy-500 bg-white',
  heading: 'border-s-navy-600 bg-navy-50/30',
  transit: 'border-s-amber-500 bg-amber-50/30',
  at_yard: 'border-s-sky-500 bg-sky-50/50',
  delivered: 'border-s-emerald-500 bg-emerald-50/40',
  completed: 'border-s-emerald-600 bg-emerald-50/30',
  cancelled: 'border-s-red-500 bg-red-50/40',
}

function LtrValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block font-mono [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

export function ContainerOperationalRow({
  orderId,
  orderStatus,
  row,
  pod,
  currencyCode,
  canUpdateContainer,
  onAssign,
  onOpenPod,
  onEditPlanning,
}: ContainerOperationalRowProps) {
  const trip = row.trip ? buildWorkspaceTrip(orderId, row.trip, row.listTrip) : null
  const atYard = row.progressStatus === 'at_yard' || trip?.status === 'at_yard'
  const hasAssignment = workspaceTripHasFleet(trip, row.trip)
  const assignmentEditable = trip ? isTripAssignmentEditable(trip.status) : false
  const needsLegacyFleet =
    Boolean(trip && assignmentEditable && !hasAssignment && !isExternalMovement(trip))
  const statusLabel = getContainerOperationalStatusLabel(
    row.progressStatus,
    trip?.status ?? row.trip?.trip_status
  )
  const tone = getContainerOperationalTone(row.progressStatus, trip?.status ?? row.trip?.trip_status)
  const sizeType = containerSizeTypeLabel(row)
  const movementLabel = workspaceCurrentMovementLabel(trip, row.progressStatus)
  const dispatchBlock = getContainerDispatchBlockReason(row.container)
  const canEditPlanning = canEditContainerPlanning(canUpdateContainer, row.progressStatus)
  const destination = formatContainerDestination(row.container)
  const receiver = formatContainerReceiver(row.container)
  const sourceLabel = containerPlanningSourceLabel(row.container)
  const showFinalPod = Boolean(trip) && !isYardDestination(trip)
  // After delivery: where the empty stands (pending → returned with proof).
  const emptyReturn = row.progress?.empty_return ?? null
  const primary = resolveContainerPrimaryAction({
    orderStatus,
    progressStatus: row.progressStatus,
    trip,
    missingPlanning: dispatchBlock === 'planning',
    needsLegacyFleet,
    podFinalized: Boolean(pod && isPodFinalized(pod)),
  })
  const hasPermission = useAuthStore((auth) => auth.hasPermission)
  const canDecideEmpty =
    hasPermission(TRANSPORT_TRIP_PERMISSIONS.store) || hasPermission(TRANSPORT_EMPTY_RETURN_PERMISSIONS.confirm)
  // Delivered, POD not attached yet: the empty's next step sits beside it.
  // Sending it to the yard (with the reason) puts it on the empties page.
  const offerEmptyReturn = primary.kind === 'pod' && emptyReturn?.state === 'pending' && canDecideEmpty
  const [emptyTripOpen, setEmptyTripOpen] = useState(false)
  const [emptyConfirmOpen, setEmptyConfirmOpen] = useState(false)
  const emptyRow: TransportEmptyReturnRow = {
    ...(emptyReturn ?? { state: 'pending' }),
    id: row.shipment_container_id,
    container_number: containerNumberLabel(row),
    container_size: row.container_size,
    container_type: row.container_type,
    delivery_trip: row.trip
      ? {
          id: row.trip.trip_id,
          trip_number: row.trip.trip_number,
          driver: row.trip.driver ? { id: row.trip.driver.id, name: row.trip.driver.name } : null,
          vehicle: row.trip.vehicle ? { id: row.trip.vehicle.id, plate_number: row.trip.vehicle.plate_number } : null,
        }
      : null,
  }

  return (
    <article
      className={cn(
        'rounded-xl border border-slate-200 border-s-4 bg-white px-3 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.03)] lg:px-4',
        TONE_CARD[tone]
      )}
    >
      <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-[minmax(8.5rem,0.9fr)_minmax(7.5rem,0.75fr)_minmax(8rem,1fr)_minmax(9rem,1.1fr)_minmax(11rem,1fr)] lg:items-center lg:gap-x-4">
        <div className="order-1 min-w-0">
          <p className="text-[11px] text-slate-400 lg:hidden">{t('الحاوية')}</p>
          <p
            className="break-all text-[15px] font-bold tracking-wide text-navy-900 sm:truncate"
            title={containerNumberLabel(row)}
          >
            <LtrValue>{containerNumberLabel(row)}</LtrValue>
          </p>
          {sizeType ? <p className="text-[11px] leading-4 text-slate-500">{sizeType}</p> : null}
          {tone === 'completed' && showFinalPod && (!pod || !isPodFinalized(pod)) ? (
            <p className="mt-0.5 text-[10px] font-medium text-amber-700">
              {TRIP_MISSING_DELIVERY_PROOF_WARNING}
            </p>
          ) : null}
        </div>

        <div className="order-2 min-w-0">
          <p className="text-[11px] text-slate-400 lg:hidden">{t('الحالة')}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge variant={TONE_BADGE[tone]} label={statusLabel} />
            {emptyReturn && emptyReturn.state !== 'not_due' ? (
              <Link
                to="/transport/empty-returns"
                className={cn(
                  'rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset hover:underline',
                  emptyReturn.state === 'returned'
                    ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                    : emptyReturn.state === 'awaiting_proof'
                      ? 'bg-amber-50 text-amber-800 ring-amber-200'
                      : 'bg-slate-100 text-slate-700 ring-slate-200'
                )}
                title={t('متابعة الفارغ من صفحة الفوارغ')}
              >
                {emptyReturn.state_label}
              </Link>
            ) : null}
          </div>
        </div>

        <div className="order-3 min-w-0">
          <p className="mb-0.5 text-[11px] text-slate-400">{t('إلى أين ستذهب')}</p>
          <p
            className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-sky-50 px-1.5 py-0.5 text-sm text-sky-900"
            title={destination}
          >
            <MapPin className="h-3 w-3 shrink-0 text-sky-600" />
            <span className="truncate">{destination}</span>
          </p>
        </div>

        <div className="order-5 min-w-0">
          <p className="text-[11px] text-slate-400">{t('الحركة الحالية')}</p>
          <p className="text-sm text-slate-800" data-testid="current-movement-summary">
            {isLegacyRentedMovement(trip) ? t('نقل مستأجر — سجل سابق') : movementLabel}
          </p>
          {atYard && !showFinalPod ? (
            <p className="text-[11px] text-slate-500">{t('ليست تسليماً للعميل')}</p>
          ) : null}
        </div>

        <div className="order-6 min-w-0 lg:justify-self-end">
          <p className="text-[11px] text-slate-400 lg:text-end">{t('الإجراء التالي')}</p>
          <div className="flex flex-col items-stretch gap-1.5 lg:items-end">
            <PrimaryAction
              kind={primary.kind}
              label={primary.label}
              orderId={orderId}
              containerId={row.id}
              trip={trip}
              pod={pod}
              onAssign={onAssign}
              onOpenPod={onOpenPod}
              onEditPlanning={onEditPlanning}
            />
            {offerEmptyReturn ? (
              <button
                type="button"
                className="btn-secondary btn-sm inline-flex w-full items-center justify-center gap-1 lg:w-auto"
                onClick={() => setEmptyTripOpen(true)}
                data-testid="container-empty-return-action"
              >
                <Truck className="h-3.5 w-3.5" />
                {t('إرجاع الفارغ')}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {emptyTripOpen ? (
        <EmptyReturnTripDialog
          row={emptyRow}
          open={emptyTripOpen}
          onOpenChange={setEmptyTripOpen}
          onChooseConfirm={() => {
            setEmptyTripOpen(false)
            setEmptyConfirmOpen(true)
          }}
        />
      ) : null}
      {emptyConfirmOpen ? (
        <EmptyReturnConfirmDialog
          row={emptyRow}
          mode="confirm"
          open={emptyConfirmOpen}
          onOpenChange={setEmptyConfirmOpen}
        />
      ) : null}

      <details className="mt-2">
        <summary className="cursor-pointer text-[11px] font-medium text-navy-700 hover:underline">
          {t('تفاصيل الحاوية')}
        </summary>
        <div className="mt-1.5 grid gap-2 rounded-lg border border-slate-100 bg-white/80 px-2.5 py-2 sm:grid-cols-2">
          <p className="text-[11px] text-slate-600">
            {t('المستلم')}: {receiver}
          </p>
          <p className="text-[11px] text-slate-600">{sourceLabel}</p>
          {canEditPlanning && primary.kind !== 'complete_planning' ? (
            <Can permission={TRANSPORT_ORDER_CONTAINER_PERMISSIONS.update}>
              <button
                type="button"
                className="text-start text-[11px] font-medium text-navy-700 hover:underline"
                onClick={onEditPlanning}
              >
                {t('تعديل بيانات الحاوية')}
              </button>
            </Can>
          ) : null}
          {trip ? (
            <Can permission={TRANSPORT_TRIP_PERMISSIONS.show}>
              <Link
                to={`/transport/trips/${trip.id}`}
                className="text-[11px] font-medium text-slate-500 hover:text-navy-700 hover:underline"
              >
                {t('تفاصيل متقدمة')}
              </Link>
            </Can>
          ) : null}
          <div className="sm:col-span-2">
            <ContainerMovementHistory
              orderId={orderId}
              containerId={row.id}
              currencyCode={currencyCode}
            />
          </div>
          {showFinalPod && primary.kind !== 'pod' ? (
            <div className="sm:col-span-2">
              <ContainerPodCell orderId={orderId} trip={trip} pod={pod} onOpen={onOpenPod} />
            </div>
          ) : null}
        </div>
      </details>
    </article>
  )
}

function PrimaryAction({
  kind,
  label,
  orderId,
  containerId,
  trip,
  pod,
  onAssign,
  onOpenPod,
  onEditPlanning,
}: {
  kind: ReturnType<typeof resolveContainerPrimaryAction>['kind']
  label: string
  orderId: number
  containerId: number
  trip: ReturnType<typeof buildWorkspaceTrip> | null
  pod: TransportPod | null
  onAssign: () => void
  onOpenPod: () => void
  onEditPlanning: () => void
}) {
  if (kind === 'none') return null

  if (kind === 'complete_planning') {
    return (
      <Can permission={TRANSPORT_ORDER_CONTAINER_PERMISSIONS.update}>
        <button type="button" className="btn-primary btn-sm w-full lg:w-auto" onClick={onEditPlanning}>
          {label}
        </button>
      </Can>
    )
  }

  if (kind === 'dispatch' || kind === 'continue_transport') {
    return (
      <Can permission={TRANSPORT_TRIP_PERMISSIONS.store}>
        <Link
          to={transportContainerDispatchPath(orderId, containerId)}
          className="btn-primary btn-sm w-full lg:w-auto"
          data-testid="container-dispatch-action"
        >
          {label}
        </Link>
      </Can>
    )
  }

  if (kind === 'assign') {
    return (
      <Can permission={TRANSPORT_TRIP_PERMISSIONS.assign}>
        <button type="button" className="btn-primary btn-sm w-full lg:w-auto" onClick={onAssign}>
          {label}
        </button>
      </Can>
    )
  }

  if (kind === 'pod') {
    return (
      <Can permission={TRANSPORT_POD_PERMISSIONS.show}>
        <button
          type="button"
          className="btn-primary btn-sm w-full lg:w-auto"
          onClick={onOpenPod}
          data-testid="container-pod-action"
        >
          {label}
        </button>
      </Can>
    )
  }

  if (kind === 'transition' && trip) {
    return <ContainerExecutionControl trip={trip} pod={pod} />
  }

  return null
}
