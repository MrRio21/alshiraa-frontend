import type { TransportTripStatus } from '../types/transportTrip.type'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

/** Ordered operational flow (excluding cancelled). */
export const TRANSPORT_TRIP_STATUS_FLOW: TransportTripStatus[] = [
  'planned',
  'assigned',
  'heading_to_pickup',
  'at_pickup',
  'loaded',
  'port_exited',
  'in_transit',
  'arrived',
  'delivered',
  'completed',
]

export const TRANSPORT_TRIP_STATUS_OPTIONS = [
  { value: 'planned' as const, label: 'مخطط لها' },
  { value: 'assigned' as const, label: 'مُسنَدة' },
  { value: 'heading_to_pickup' as const, label: 'جاري التوجه للاستلام' },
  { value: 'at_pickup' as const, label: 'وصلت السيارة لموقع الاستلام' },
  { value: 'loaded' as const, label: 'تم تحميل الشحنة' },
  { value: 'port_exited' as const, label: 'خرجت الشحنة من موقع الاستلام' },
  { value: 'in_transit' as const, label: 'الشحنة في الطريق' },
  { value: 'arrived' as const, label: 'وصلت لموقع التسليم' },
  { value: 'delivered' as const, label: 'تم التسليم' },
  { value: 'completed' as const, label: 'اكتمل النقل' },
  { value: 'cancelled' as const, label: 'ملغاة' },
]

export const TRANSPORT_TRIP_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  ...TRANSPORT_TRIP_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
]

export const TRANSPORT_TRIP_SORT_OPTIONS = [
  { value: 'created_at', label: 'تاريخ الإنشاء' },
  { value: 'trip_number', label: 'رقم الرحلة' },
  { value: 'planned_start_at', label: 'موعد البدء المخطط' },
  { value: 'status', label: 'حالة الرحلة' },
  { value: 'updated_at', label: 'آخر تحديث' },
]

export function getTransportTripStatusLabel(
  status: TransportTripStatus | string,
  options?: { pickupIsPort?: boolean }
): string {
  if (status === 'port_exited' && options?.pickupIsPort) {
    return 'خرجت الشحنة من الميناء'
  }
  return TRANSPORT_TRIP_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? String(status)
}

export function getTransportTripStatusVariant(status: TransportTripStatus | string): BadgeVariant {
  switch (status) {
    case 'planned':
      return 'neutral'
    case 'assigned':
    case 'heading_to_pickup':
      return 'navy'
    case 'at_pickup':
    case 'loaded':
    case 'port_exited':
    case 'in_transit':
    case 'arrived':
      return 'warning'
    case 'delivered':
    case 'completed':
      return 'success'
    case 'cancelled':
      return 'danger'
    default:
      return 'neutral'
  }
}

export const TRIP_ASSIGNMENT_EDITABLE_STATUSES: TransportTripStatus[] = ['planned', 'assigned']

export const TRIP_CARGO_MUTABLE_STATUSES: TransportTripStatus[] = ['planned', 'assigned']

export const TRIP_TERMINAL_STATUSES: TransportTripStatus[] = ['completed', 'cancelled']

export const TRIP_EXECUTION_STATUSES: TransportTripStatus[] = [
  'heading_to_pickup',
  'at_pickup',
  'loaded',
  'port_exited',
  'in_transit',
  'arrived',
  'delivered',
  'completed',
]

/** Trip statuses that allow creating a draft POD (Backend `allowsPodDraft`). */
export const TRIP_POD_DRAFT_STATUSES: TransportTripStatus[] = [
  'assigned',
  'heading_to_pickup',
  'at_pickup',
  'loaded',
  'port_exited',
  'in_transit',
  'arrived',
  'delivered',
  'completed',
]

export const TRIP_POD_FINALIZE_STATUSES: TransportTripStatus[] = ['delivered', 'completed']

export const TRANSPORT_TRIP_PERMISSIONS = {
  index: 'transport-trips.index',
  show: 'transport-trips.show',
  store: 'transport-trips.store',
  update: 'transport-trips.update',
  assign: 'transport-trips.assign',
  transition: 'transport-trips.transition',
  cancel: 'transport-trips.cancel',
  statusLogsIndex: 'transport-trip-status-logs.index',
  containersIndex: 'transport-trip-containers.index',
  containersStore: 'transport-trip-containers.store',
  containersDestroy: 'transport-trip-containers.destroy',
} as const

export const SEA_CONTAINER_EXECUTION_BLOCK_MESSAGE =
  'يجب ربط حاوية واحدة على الأقل بالرحلة قبل بدء التنفيذ.'

/** Next status in the happy-path flow, or null if terminal/unknown. */
export function getNextTripStatus(
  current: TransportTripStatus | string
): TransportTripStatus | null {
  const idx = TRANSPORT_TRIP_STATUS_FLOW.indexOf(current as TransportTripStatus)
  if (idx < 0 || idx >= TRANSPORT_TRIP_STATUS_FLOW.length - 1) return null
  return TRANSPORT_TRIP_STATUS_FLOW[idx + 1]
}

/**
 * Next status the officer can send through the transition API.
 * `planned → assigned` is assignment, not an execution transition.
 */
export function getExecutableNextStatus(
  current: TransportTripStatus | string
): TransportTripStatus | null {
  const next = getNextTripStatus(current)
  if (!next || next === 'assigned') return null
  return next
}

/** Action label for the single next-step transition button. */
export function getTripTransitionActionLabel(
  nextStatus: TransportTripStatus | string,
  options?: { pickupIsPort?: boolean }
): string {
  switch (nextStatus) {
    case 'heading_to_pickup':
      return 'بدأ التوجه للاستلام'
    case 'at_pickup':
      return 'وصل إلى موقع الاستلام'
    case 'loaded':
      return 'تم التحميل'
    case 'port_exited':
      return options?.pickupIsPort ? 'خرج من الميناء' : 'خرج من موقع الاستلام'
    case 'in_transit':
      return 'في الطريق'
    case 'arrived':
      return 'وصل إلى موقع التسليم'
    case 'delivered':
      return 'تم التسليم'
    case 'completed':
      return 'إكمال الرحلة'
    default:
      return getTransportTripStatusLabel(nextStatus, options)
  }
}
