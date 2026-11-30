import axios from 'axios'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import type { Shipment } from '@/features/shipments/types/shipment.type'
import {
  getExecutableNextStatus,
  SEA_CONTAINER_EXECUTION_BLOCK_MESSAGE,
  TRIP_ASSIGNMENT_EDITABLE_STATUSES,
  TRIP_CARGO_MUTABLE_STATUSES,
  TRIP_EXECUTION_STATUSES,
  TRIP_MISSING_ASSIGNMENT_MESSAGE,
  TRIP_MISSING_DELIVERY_PROOF_MESSAGE,
  TRIP_POD_DRAFT_STATUSES,
  TRIP_POD_FINALIZE_STATUSES,
  TRIP_TERMINAL_STATUSES,
} from '../constants/transportTrip.constants'
import {
  isEmptyLeg,
  isExternalMovement,
  isYardDestination,
  tripHasRequiredAssignment,
} from './transportMovement.helpers'
import type { TransportOrder } from '../types/transportOrder.type'
import type { TransportPod } from '../types/transportPod.type'
import type { TransportTrip, TransportTripStatus } from '../types/transportTrip.type'
import type { TransportResourceAvailability } from '../types/transportAvailability.type'
import type { TransportWorkQueueItem } from '../types/transportWorkQueue.type'
import { isPodFinalized } from './transportPod.helpers'
import { t } from '@/i18n/t'

export function isTripAssignmentEditable(status: TransportTripStatus | string): boolean {
  return TRIP_ASSIGNMENT_EDITABLE_STATUSES.includes(status as TransportTripStatus)
}

export function isTripCargoMutable(status: TransportTripStatus | string): boolean {
  return TRIP_CARGO_MUTABLE_STATUSES.includes(status as TransportTripStatus)
}

export function isTripCancellable(status: TransportTripStatus | string): boolean {
  return !TRIP_TERMINAL_STATUSES.includes(status as TransportTripStatus)
}

export function canAssignTrip(
  trip: Pick<TransportTrip, 'status'>
): boolean {
  return isTripAssignmentEditable(trip.status)
}

export function canCancelTrip(trip: Pick<TransportTrip, 'status'>): boolean {
  return isTripCancellable(trip.status)
}

export function isTripExecutionStarted(status: TransportTripStatus | string): boolean {
  return TRIP_EXECUTION_STATUSES.includes(status as TransportTripStatus)
}

export function isTripTerminal(status: TransportTripStatus | string): boolean {
  return TRIP_TERMINAL_STATUSES.includes(status as TransportTripStatus)
}

export function tripAllowsPodDraft(status: TransportTripStatus | string): boolean {
  return TRIP_POD_DRAFT_STATUSES.includes(status as TransportTripStatus)
}

export function tripAllowsPodFinalize(status: TransportTripStatus | string): boolean {
  return TRIP_POD_FINALIZE_STATUSES.includes(status as TransportTripStatus)
}

export function tripPodRecordStatus(
  trip: Pick<TransportTrip, 'pod_status' | 'has_pod'>
): string {
  if (trip.pod_status && trip.pod_status !== 'none') return trip.pod_status
  if (trip.has_pod) return 'draft'
  return 'none'
}

export function isPickupPort(trip: Pick<TransportTrip, 'pickup'>): boolean {
  const type = trip.pickup?.location?.location_type
  if (type === 0 || type === '0' || type === 'port') return true
  const label = trip.pickup?.location?.location_type_label ?? ''
  return label.includes(t('ميناء')) || label.toLowerCase().includes('port')
}

export function tripHasDriverAndVehicle(
  trip: Pick<TransportTrip, 'driver_id' | 'vehicle_id' | 'is_assigned' | 'driver' | 'vehicle'>
): boolean {
  return Boolean((trip.driver_id ?? trip.driver?.id) && (trip.vehicle_id ?? trip.vehicle?.id))
}

export function seaContainerExecutionBlocked(
  trip: Pick<TransportTrip, 'containers' | 'containers_count'>,
  seaContainer: boolean
): boolean {
  return isSeaContainerTripIncomplete(trip, seaContainer)
}

/**
 * Delivery proof = finalized POD.
 * Pass `pod` when known (`null` = no POD). Omit to fall back to `trip.pod_status`.
 */
export function hasFinalizedDeliveryProof(
  trip: Pick<TransportTrip, 'pod_required' | 'pod_status'>,
  pod?: TransportPod | null
): boolean {
  if (trip.pod_required === false) return true
  if (pod !== undefined) return pod != null && isPodFinalized(pod)
  return trip.pod_status === 'finalized'
}

/** Sea trip: every linked container POD must be finalized (or trip.pod_status when pods unknown). */
export function hasSeaTripDeliveryProof(
  trip: Pick<
    TransportTrip,
    'pod_required' | 'pod_status' | 'containers_count' | 'containers'
  >,
  pods?: TransportPod[] | null
): boolean {
  if (trip.pod_required === false) return true
  if (pods == null) return trip.pod_status === 'finalized'

  const total = trip.containers_count ?? trip.containers?.length ?? 0
  const containerPods = pods.filter((row) => row.shipment_container_id != null)
  if (total > 0) {
    return containerPods.filter(isPodFinalized).length >= total
  }
  if (containerPods.length > 0) {
    return containerPods.every(isPodFinalized)
  }
  return pods.some(isPodFinalized)
}

export type CanTransitionTripOptions = {
  /** Single-trip / single-container POD. Prefer over trip.pod_status when loaded. */
  pod?: TransportPod | null
  /** When set, overrides pod/trip fields for the completed gate (e.g. sea multi-POD). */
  deliveryProofReady?: boolean
}

export function canTransitionTrip(
  trip: Pick<
    TransportTrip,
    | 'status'
    | 'driver_id'
    | 'vehicle_id'
    | 'is_assigned'
    | 'driver'
    | 'vehicle'
    | 'carrier_id'
    | 'carrier'
    | 'execution_type'
    | 'execution_mode'
    | 'destination_type'
    | 'leg_type'
    | 'containers'
    | 'containers_count'
    | 'pod_required'
    | 'pod_status'
  >,
  seaContainer: boolean,
  options?: CanTransitionTripOptions
): { allowed: boolean; next: TransportTripStatus | null; reason: string | null } {
  if (isTripTerminal(trip.status)) {
    return { allowed: false, next: null, reason: null }
  }

  const next = getExecutableNextStatus(trip.status, trip.destination_type)
  if (!next) {
    return { allowed: false, next: null, reason: null }
  }

  if (next === 'heading_to_pickup') {
    const missing: string[] = []
    if (!tripHasRequiredAssignment(trip)) {
      missing.push(
        isExternalMovement(trip)
          ? t('يجب تعيين شركة النقل قبل بدء التنفيذ.')
          : TRIP_MISSING_ASSIGNMENT_MESSAGE
      )
    }
    if (seaContainerExecutionBlocked(trip, seaContainer)) {
      missing.push(SEA_CONTAINER_EXECUTION_BLOCK_MESSAGE)
    }
    if (missing.length > 0) {
      return { allowed: false, next, reason: missing.join(' ') }
    }
  }

  // An empty leg has no POD: the customer already signed for the delivery.
  if (next === 'completed' && !isYardDestination(trip) && !isEmptyLeg(trip)) {
    const proofReady =
      options?.deliveryProofReady ?? hasFinalizedDeliveryProof(trip, options?.pod)
    if (!proofReady) {
      return { allowed: false, next, reason: TRIP_MISSING_DELIVERY_PROOF_MESSAGE }
    }
  }

  return { allowed: true, next, reason: null }
}

export function formatDepartureDelay(
  minutes: number | null | undefined
): { text: string; tone: 'early' | 'ontime' | 'delayed' } | null {
  if (minutes == null || Number.isNaN(minutes)) return null
  if (minutes === 0) return { text: t('في الموعد'), tone: 'ontime' }

  const abs = Math.abs(minutes)
  const hours = Math.floor(abs / 60)
  const mins = abs % 60
  const duration =
    hours > 0 && mins > 0
      ? `${hours} ساعة و${mins} دقيقة`
      : hours > 0
        ? `${hours} ساعة`
        : `${mins} دقيقة`

  if (minutes < 0) return { text: `مبكرة بـ ${duration}`, tone: 'early' }
  return { text: `متأخرة بـ ${duration}`, tone: 'delayed' }
}

export function nowDatetimeLocal(): string {
  const date = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function datetimeLocalToIso(value: string): string | null {
  if (!value.trim()) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

export function statusLogActorName(log: {
  changed_by_user?: { name?: string | null } | null
  created_by_user?: { name?: string | null } | null
}): string | null {
  return log.changed_by_user?.name?.trim() || log.created_by_user?.name?.trim() || null
}

export function statusLogOccurredAt(log: {
  occurred_at?: string | null
  created_at?: string | null
}): string | null {
  return log.occurred_at || log.created_at || null
}

export function isSeaContainerCargo(
  shipment?: Pick<Shipment, 'shipment_mode' | 'cargo_form'> | null,
  order?: Pick<TransportOrder, 'shipment'> | null,
  workItem?: Pick<TransportWorkQueueItem, 'shipment_mode' | 'cargo_form'> | null
): boolean {
  const mode =
    shipment?.shipment_mode ?? workItem?.shipment_mode ?? order?.shipment?.shipment_mode ?? null
  const form =
    shipment?.cargo_form ?? workItem?.cargo_form ?? order?.shipment?.cargo_form ?? null
  return mode === 'sea' && form === 'container'
}

/** Work queue is the source of expected departure; trip payload is a fallback. */
export function resolveTripExpectedDeparture(
  trip: Pick<TransportTrip, 'expected_departure_at'>,
  workItem?: Pick<TransportWorkQueueItem, 'expected_departure_at'> | null,
  workItemLoaded = false
): string | null | undefined {
  if (workItemLoaded) return workItem?.expected_departure_at ?? null
  return trip.expected_departure_at
}

export function latestTripExecutionTimestamp(
  trip: Pick<
    TransportTrip,
    | 'actual_start_at'
    | 'actual_arrival_pickup_at'
    | 'port_arrived_at'
    | 'loaded_at'
    | 'port_exited_at'
    | 'arrived_at'
    | 'delivered_at'
    | 'completed_at'
  >
): string | null {
  const stamps = [
    trip.actual_start_at,
    trip.port_arrived_at,
    trip.actual_arrival_pickup_at,
    trip.loaded_at,
    trip.port_exited_at,
    trip.arrived_at,
    trip.delivered_at,
    trip.completed_at,
  ].filter((value): value is string => Boolean(value))

  if (stamps.length === 0) return null
  return stamps.reduce((latest, current) =>
    new Date(current).getTime() > new Date(latest).getTime() ? current : latest
  )
}

export function tripContainerNumbers(trip: Pick<TransportTrip, 'containers'>): string[] {
  return (trip.containers ?? [])
    .map((container) => container.container_number)
    .filter((value): value is string => Boolean(value))
}

export function isSeaContainerTripIncomplete(
  trip: Pick<TransportTrip, 'containers' | 'containers_count'>,
  seaContainer: boolean
): boolean {
  if (!seaContainer) return false
  const count = trip.containers_count ?? trip.containers?.length ?? 0
  return count === 0
}

export function otherActiveTrips(
  availability?: TransportResourceAvailability | null,
  excludeTripId?: number
) {
  return (availability?.active_trips ?? []).filter((trip) => trip.trip_id !== excludeTripId)
}

export function isResourceBusyElsewhere(
  availability?: TransportResourceAvailability | null,
  excludeTripId?: number
): boolean {
  return otherActiveTrips(availability, excludeTripId).length > 0
}

export function busyAvailabilityMessage(
  kind: 'driver' | 'vehicle',
  availability?: TransportResourceAvailability | null,
  excludeTripId?: number
): string {
  const others = otherActiveTrips(availability, excludeTripId)
  const headline =
    kind === 'driver' ? t('السائق لديه رحلة نشطة أخرى') : t('المركبة مرتبطة برحلة نشطة أخرى')
  if (others.length === 0) return headline
  const first = others[0]
  const context = [
    first.trip_number,
    first.shipment_transaction_number,
    first.order_number,
  ]
    .filter(Boolean)
    .join(' · ')
  return context ? `${headline} — ${context}` : headline
}

export function extractTransportDoubleBookingError(error: unknown): {
  httpStatus: 409
  message: string
} | null {
  if (!axios.isAxiosError(error) || error.response?.status !== 409) return null
  return {
    httpStatus: 409,
    message: getErrorMessage(error, t('تعارض في الحاوية أو بيانات الرحلة')),
  }
}

export function extractAssignmentFormError(error: unknown): string | null {
  const fieldErrors = getValidationErrors(error)
  if (!fieldErrors) return null
  return Object.values(fieldErrors).flat()[0] ?? null
}

export function formatDriverLabel(driver: {
  driver_code?: string | null
  name?: string | null
  phone?: string | null
}): string {
  const parts = [driver.driver_code, driver.name, driver.phone].filter(Boolean)
  return parts.join(' — ') || '—'
}

export function formatVehicleLabel(vehicle: {
  vehicle_code?: string | null
  plate_key?: string | null
  plate_number?: string | null
}): string {
  const plate = vehicle.plate_key ?? vehicle.plate_number
  const parts = [vehicle.vehicle_code, plate].filter(Boolean)
  return parts.join(' — ') || '—'
}

/** Best-effort match from the vehicles list (`default_driver_id`). No driver→vehicle API exists. */
export function findSuggestedVehicleForDriver<
  T extends { id: number; default_driver_id?: number | null },
>(vehicles: T[], driverId: number | null | undefined): T | null {
  if (!driverId) return null
  return vehicles.find((vehicle) => vehicle.default_driver_id === driverId) ?? null
}

export function tripContainerLabel(container: {
  container_number?: string | null
  shipment_container_id?: number
  id?: number
}): string {
  return container.container_number?.trim() || `#${container.shipment_container_id ?? container.id}`
}
