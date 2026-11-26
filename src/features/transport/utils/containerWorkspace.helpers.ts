import {
  getExecutableNextStatus,
  getTransportTripStatusLabel,
  toActiveTripFlowStatus,
} from '../constants/transportTrip.constants'
import type { TransportOrder, TransportOrderContainer } from '../types/transportOrder.type'
import type { TransportPod } from '../types/transportPod.type'
import type { TransportTrip, TransportTripStatus } from '../types/transportTrip.type'
import type {
  TransportContainerProgress,
  TransportContainerProgressRow,
  TransportContainerProgressSummary,
  TransportContainerProgressTrip,
} from '../types/transportTripContainer.type'
import { findPodForContainer } from './transportPod.helpers'
import { formatPlanningPointLabel, formatTransportCityName } from './transportOrder.helpers'
import { formatDriverLabel, formatVehicleLabel, isTripTerminal } from './transportTrip.helpers'
import {
  formatCurrentMovementSummary,
  isYardDestination,
  tripHasRequiredAssignment,
} from './transportMovement.helpers'
import {
  CONTAINER_DISPATCH_ACTION,
  CONTAINER_DISPATCH_PLANNING_ACTION,
  CONTAINER_NEXT_MOVEMENT_ACTION,
} from '../constants/transportMovement.constants'
import { t } from '@/i18n/t'

export function transportContainerWorkspacePath(orderId: number): string {
  return `/transport/orders/${orderId}/workspace`
}

export function transportContainerDispatchPath(orderId: number, containerId: number): string {
  return `/transport/orders/${orderId}/containers/${containerId}/dispatch`
}

export function transportOrderDetailsPath(orderId: number): string {
  return `/transport/orders/${orderId}`
}

export function transportOrderEditPath(
  orderId: number,
  from?: 'workspace'
): string {
  const base = `/transport/orders/${orderId}/edit`
  return from === 'workspace' ? `${base}?from=workspace` : base
}

export function transportOrderDailyPath(orderId: number, seaContainer: boolean): string {
  return seaContainer ? transportContainerWorkspacePath(orderId) : transportOrderDetailsPath(orderId)
}

export type ContainerOperationalTone =
  | 'unplanned'
  | 'planned'
  | 'heading'
  | 'transit'
  | 'at_yard'
  | 'delivered'
  | 'completed'
  | 'cancelled'

export interface ContainerWorkspaceRow {
  id: number
  shipment_container_id: number
  container: TransportOrderContainer
  container_number: string | null
  container_size: string | null
  container_type: string | null
  customer_price: string | number | null
  progressStatus: string
  progress: TransportContainerProgressRow | null
  trip: TransportContainerProgressTrip | null
  listTrip: TransportTrip | null
}

export function containerSizeTypeLabel(row: {
  container_size?: string | null
  container_type?: string | null
}): string {
  return [row.container_size, row.container_type].filter(Boolean).join(' ') || ''
}

export function containerNumberLabel(row: {
  container_number?: string | null
  shipment_container_id: number
}): string {
  return row.container_number?.trim() || `#${row.shipment_container_id}`
}

export function buildContainerWorkspaceRows(
  containers: TransportOrderContainer[],
  progress: TransportContainerProgress | undefined,
  trips: TransportTrip[]
): ContainerWorkspaceRow[] {
  const progressById = new Map(
    (progress?.containers ?? []).map((row) => [row.shipment_container_id, row])
  )
  const tripsById = new Map(trips.map((trip) => [trip.id, trip]))

  return containers.map((container) => {
    const shipmentContainerId = container.shipment_container_id
    const progressRow = progressById.get(shipmentContainerId) ?? null
    const trip = progressRow?.trip ?? null
    const listTrip = trip ? tripsById.get(trip.trip_id) ?? null : null

    return {
      id: container.id,
      shipment_container_id: shipmentContainerId,
      container,
      container_number:
        container.container_number?.trim() ||
        container.shipment_container?.container_number?.trim() ||
        progressRow?.container_number?.trim() ||
        null,
      container_size:
        container.shipment_container?.container_size ?? progressRow?.container_size ?? null,
      container_type:
        container.shipment_container?.container_type ?? progressRow?.container_type ?? null,
      customer_price: container.customer_price ?? null,
      progressStatus:
        container.operational_status?.trim() || progressRow?.status || 'unplanned',
      progress: progressRow,
      trip,
      listTrip,
    }
  })
}

export function buildWorkspaceTrip(
  orderId: number,
  progressTrip: TransportContainerProgressTrip,
  listTrip?: TransportTrip | null
): TransportTrip {
  const status = (progressTrip.trip_status || listTrip?.status || 'planned') as TransportTripStatus
  const driverId = listTrip?.driver_id ?? progressTrip.driver?.id ?? listTrip?.driver?.id ?? null
  const vehicleId = listTrip?.vehicle_id ?? progressTrip.vehicle?.id ?? listTrip?.vehicle?.id ?? null

  if (listTrip) {
    return {
      ...listTrip,
      status: progressTrip.trip_status ? status : listTrip.status,
      driver_id: driverId,
      vehicle_id: vehicleId,
      containers_count: Math.max(listTrip.containers_count ?? listTrip.containers?.length ?? 0, 1),
    }
  }

  return {
    id: progressTrip.trip_id,
    trip_number: progressTrip.trip_number,
    transport_order_id: orderId,
    status,
    status_label: progressTrip.trip_status
      ? getTransportTripStatusLabel(toActiveTripFlowStatus(progressTrip.trip_status) ?? progressTrip.trip_status)
      : undefined,
    driver_id: driverId,
    driver: progressTrip.driver
      ? {
          id: progressTrip.driver.id,
          driver_code: progressTrip.driver.driver_code,
          name: progressTrip.driver.name,
          phone: progressTrip.driver.phone,
        }
      : null,
    vehicle_id: vehicleId,
    vehicle: progressTrip.vehicle
      ? {
          id: progressTrip.vehicle.id,
          vehicle_code: progressTrip.vehicle.vehicle_code,
          plate_number: progressTrip.vehicle.plate_number,
        }
      : null,
    created_at: '',
    updated_at: '',
    containers_count: 1,
  }
}

function operationalToneFromActiveStatus(
  status: string | null | undefined
): ContainerOperationalTone | null {
  switch (status) {
    case 'planned':
      return 'planned'
    case 'heading_to_pickup':
      return 'heading'
    case 'in_transit':
      return 'transit'
    case 'at_yard':
      return 'at_yard'
    case 'delivered':
      return 'delivered'
    case 'completed':
      return 'completed'
    case 'cancelled':
      return 'cancelled'
    default:
      return null
  }
}

export function getContainerOperationalTone(
  progressStatus: string,
  tripStatus?: string | null
): ContainerOperationalTone {
  if (progressStatus === 'at_yard' || tripStatus === 'at_yard') {
    return 'at_yard'
  }

  const active = tripStatus ? toActiveTripFlowStatus(tripStatus) ?? tripStatus : null
  if (active === 'at_yard') return 'at_yard'
  const fromTrip = operationalToneFromActiveStatus(active)
  if (fromTrip) return fromTrip

  switch (progressStatus) {
    case 'planned':
    case 'assigned':
      return 'planned'
    case 'moving':
    case 'heading_to_pickup':
    case 'in_transit':
      return 'transit'
    case 'at_yard':
      return 'at_yard'
    case 'delivered':
      return 'delivered'
    case 'completed':
      return 'completed'
    case 'cancelled':
      return 'cancelled'
    default:
      return 'unplanned'
  }
}

export function getContainerOperationalStatusLabel(
  progressStatus: string,
  tripStatus?: string | null
): string {
  switch (getContainerOperationalTone(progressStatus, tripStatus)) {
    case 'planned':
      return t('جاهزة للنقل')
    case 'heading':
      return t('في الطريق')
    case 'transit':
      return t('في الطريق')
    case 'at_yard':
      return t('في الساحة')
    case 'delivered':
      return t('تم التسليم للعميل')
    case 'completed':
      return t('مكتملة')
    case 'cancelled':
      return t('ملغاة')
    default:
      return t('بانتظار التجهيز')
  }
}

export function getContainerWorkspaceActionLabel(
  tripStatus: string | null | undefined,
  destinationType?: string | null
): string | null {
  if (!tripStatus) return null
  const next = getExecutableNextStatus(tripStatus, destinationType)
  switch (next) {
    case 'heading_to_pickup':
      return t('بدء التوجه للاستلام')
    case 'in_transit':
      return t('تأكيد أن الشحنة في الطريق')
    case 'at_yard':
      return t('تأكيد الوصول للساحة')
    case 'delivered':
      return t('تأكيد الوصول للعميل')
    case 'completed':
      return destinationType === 'company_yard' || destinationType === 'external_yard'
        ? t('إكمال حركة الساحة')
        : t('إكمال النقل')
    default:
      return null
  }
}

export type ContainerPrimaryActionKind =
  | 'complete_planning'
  | 'dispatch'
  | 'continue_transport'
  | 'assign'
  | 'transition'
  | 'pod'
  | 'none'

export interface ContainerPrimaryAction {
  kind: ContainerPrimaryActionKind
  label: string
}

export function resolveContainerPrimaryAction(input: {
  orderStatus?: string | null
  progressStatus: string
  trip: TransportTrip | null
  /** Ignored: price is not part of the operational flow. */
  missingPrice?: boolean
  missingPlanning: boolean
  needsLegacyFleet: boolean
  podFinalized: boolean
}): ContainerPrimaryAction {
  // Price lives in the client contract and the driver reply, so it never
  // blocks opening dispatch / continue-transport.
  const { orderStatus, progressStatus, trip, missingPlanning, needsLegacyFleet, podFinalized } =
    input

  if (orderStatus === 'completed' || orderStatus === 'cancelled') {
    return { kind: 'none', label: '' }
  }

  const atYard = progressStatus === 'at_yard' || trip?.status === 'at_yard'
  const yardMovement = Boolean(trip && isYardDestination(trip))
  const customerCompleted =
    !yardMovement &&
    (progressStatus === 'completed' || trip?.status === 'completed') &&
    podFinalized
  if (customerCompleted) {
    return { kind: 'none', label: '' }
  }

  const needsFirstMovement = !trip && !atYard
  const yardReadyForNext = atYard && (!trip || isTripTerminal(trip.status))
  const awaitingDispatch = needsFirstMovement || yardReadyForNext

  if (awaitingDispatch && missingPlanning) {
    return { kind: 'complete_planning', label: t(CONTAINER_DISPATCH_PLANNING_ACTION) }
  }
  if (yardReadyForNext) {
    return { kind: 'continue_transport', label: t(CONTAINER_NEXT_MOVEMENT_ACTION) }
  }
  if (needsFirstMovement) {
    return { kind: 'dispatch', label: t(CONTAINER_DISPATCH_ACTION) }
  }
  if (needsLegacyFleet) {
    return { kind: 'assign', label: t('استكمال التعيين') }
  }

  const customerDelivered =
    !yardMovement &&
    (trip?.status === 'delivered' ||
      trip?.status === 'completed' ||
      progressStatus === 'delivered')
  if (customerDelivered && !podFinalized) {
    return { kind: 'pod', label: t('إثبات التسليم') }
  }

  if (trip && !isTripTerminal(trip.status)) {
    const label = getContainerWorkspaceActionLabel(trip.status, trip.destination_type)
    if (label) return { kind: 'transition', label }
  }

  return { kind: 'none', label: '' }
}

export function workspaceTripHasFleet(
  trip: TransportTrip | null | undefined,
  progressTrip?: TransportContainerProgressTrip | null
): boolean {
  if (trip && tripHasRequiredAssignment(trip)) return true
  if (trip && (trip.carrier_id || trip.carrier?.id)) return true
  return Boolean(progressTrip?.driver?.id && progressTrip?.vehicle?.id)
}

export function workspaceCurrentMovementLabel(
  trip?: TransportTrip | null,
  progressStatus?: string | null
): string {
  return formatCurrentMovementSummary(trip, progressStatus)
}

export function workspaceDriverLabel(
  trip?: TransportTrip | null,
  progressTrip?: TransportContainerProgressTrip | null
): string {
  if (trip?.driver) return formatDriverLabel(trip.driver)
  if (progressTrip?.driver) {
    return formatDriverLabel({
      driver_code: progressTrip.driver.driver_code,
      name: progressTrip.driver.name,
      phone: progressTrip.driver.phone,
    })
  }
  return '—'
}

export function workspaceVehicleLabel(
  trip?: TransportTrip | null,
  progressTrip?: TransportContainerProgressTrip | null
): string {
  if (trip?.vehicle) return formatVehicleLabel(trip.vehicle)
  if (progressTrip?.vehicle) {
    return formatVehicleLabel({
      vehicle_code: progressTrip.vehicle.vehicle_code,
      plate_number: progressTrip.vehicle.plate_number,
    })
  }
  return '—'
}

export type WorkspacePodState = 'none' | 'draft' | 'finalized' | 'ready_to_print' | 'awaiting_proof' | 'confirmed'

export function workspacePodState(
  pod: TransportPod | null | undefined,
  tripStatus?: string | null
): WorkspacePodState {
  if (!pod) return 'none'
  if (pod.finalized === true || pod.status === 'finalized') return 'confirmed'
  const delivered =
    tripStatus === 'delivered' ||
    tripStatus === 'completed' ||
    pod.trip?.status === 'delivered' ||
    pod.trip?.status === 'completed'
  if (delivered) return 'awaiting_proof'
  return 'ready_to_print'
}

export function workspacePodStateLabel(state: WorkspacePodState): string {
  switch (state) {
    case 'ready_to_print':
    case 'draft':
      return t('جاهز للطباعة')
    case 'awaiting_proof':
      return t('بانتظار إثبات التسليم')
    case 'confirmed':
    case 'finalized':
      return t('تم إثبات التسليم')
    default:
      return '—'
  }
}

export function findWorkspacePod(
  podsByTripId: Map<number, TransportPod[]>,
  tripId: number | undefined,
  shipmentContainerId: number
): TransportPod | null {
  if (!tripId) return null
  return findPodForContainer(podsByTripId.get(tripId), shipmentContainerId)
}

/** Resolve POD from order-level templates (works before Trip). */
export function findOrderWorkspacePod(
  orderPods: TransportPod[] | undefined,
  shipmentContainerId: number
): TransportPod | null {
  return findPodForContainer(orderPods, shipmentContainerId)
}

export interface ContainerProgressSummaryItem {
  key: string
  count: number
  label: string
}

export function containerProgressSummaryItems(
  summary: TransportContainerProgressSummary | undefined
): ContainerProgressSummaryItem[] {
  if (!summary) return []
  const planned = (summary.planned_containers ?? 0) + (summary.assigned_containers ?? 0)
  return [
    { key: 'completed', count: summary.completed_containers ?? 0, label: t('مكتملة') },
    { key: 'delivered', count: summary.delivered_containers ?? 0, label: t('تم التسليم للعميل') },
    { key: 'at_yard', count: summary.at_yard_containers ?? 0, label: t('في الساحة') },
    { key: 'moving', count: summary.moving_containers ?? 0, label: t('في الطريق') },
    { key: 'planned', count: planned, label: t('جاهزة للنقل') },
    { key: 'unplanned', count: summary.unplanned_containers ?? 0, label: t('بانتظار التجهيز') },
  ].filter((item) => item.count > 0)
}

export function orderClientName(order: TransportOrder): string {
  return order.client?.name_ar?.trim() || order.client?.name?.trim() || '—'
}

export function orderRouteLabel(order: TransportOrder): string {
  const pickup =
    formatPlanningPointLabel(order.pickup, order.pickup_city) !== '—'
      ? formatPlanningPointLabel(order.pickup, order.pickup_city)
      : formatTransportCityName(order.pickup_city) || '—'
  const delivery =
    formatPlanningPointLabel(order.delivery, order.delivery_city) !== '—'
      ? formatPlanningPointLabel(order.delivery, order.delivery_city)
      : formatTransportCityName(order.delivery_city) || '—'
  if (pickup === '—' && delivery === '—') return '—'
  return `${pickup} إلى ${delivery}`
}
