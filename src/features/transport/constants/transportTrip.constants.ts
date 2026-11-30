import type { TransportTripStatus } from '../types/transportTrip.type'
import { t } from '@/i18n/t'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

/** Current V1 operational flow (excluding cancelled). */
export const TRANSPORT_TRIP_STATUS_FLOW: TransportTripStatus[] = [
  'planned',
  'heading_to_pickup',
  'in_transit',
  'delivered',
  'completed',
]

/** Retired statuses kept only for historical Trip display. Not part of V1 execution. */
export const RETIRED_TRIP_STATUSES: TransportTripStatus[] = [
  'assigned',
  'at_pickup',
  'loaded',
  'port_exited',
  'arrived',
]

export const TRANSPORT_TRIP_STATUS_OPTIONS = [
  { value: 'planned' as const, label: 'مخطط' },
  { value: 'assigned' as const, label: 'مُسنَدة' },
  { value: 'heading_to_pickup' as const, label: 'متجه للاستلام' },
  { value: 'at_pickup' as const, label: 'وصلت السيارة لموقع الاستلام' },
  { value: 'loaded' as const, label: 'تم تحميل الشحنة' },
  { value: 'port_exited' as const, label: 'خرجت الشحنة من موقع الاستلام' },
  { value: 'in_transit' as const, label: 'في الطريق' },
  { value: 'arrived' as const, label: 'وصلت لموقع التسليم' },
  { value: 'at_yard' as const, label: 'في الساحة' },
  { value: 'delivered' as const, label: 'تم الوصول للعميل' },
  { value: 'completed' as const, label: 'مكتمل' },
  { value: 'cancelled' as const, label: 'ملغى' },
]

const ACTIVE_TRIP_FILTER_STATUSES = [
  { value: 'planned' as const, label: 'مخطط' },
  { value: 'heading_to_pickup' as const, label: 'متجه للاستلام' },
  { value: 'in_transit' as const, label: 'في الطريق' },
  { value: 'at_yard' as const, label: 'في الساحة' },
  { value: 'delivered' as const, label: 'تم الوصول للعميل' },
  { value: 'completed' as const, label: 'مكتمل' },
  { value: 'cancelled' as const, label: 'ملغى' },
]

export const TRANSPORT_TRIP_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  ...ACTIVE_TRIP_FILTER_STATUSES.map((o) => ({ value: o.value, label: o.label })),
]

export const TRANSPORT_TRIP_SORT_OPTIONS = [
  { value: 'created_at', label: 'تاريخ الإنشاء' },
  { value: 'trip_number', label: 'رقم الرحلة' },
  { value: 'planned_start_at', label: 'موعد البدء المخطط' },
  { value: 'status', label: 'حالة الرحلة' },
  { value: 'updated_at', label: 'آخر تحديث' },
]

export function isRetiredTripStatus(status: TransportTripStatus | string): boolean {
  return RETIRED_TRIP_STATUSES.includes(status as TransportTripStatus)
}

/**
 * Map a (possibly historical) status onto the current V1 timeline step.
 * Retired statuses never become timeline steps of their own.
 */
export function toActiveTripFlowStatus(
  status: TransportTripStatus | string
): TransportTripStatus | null {
  switch (status) {
    case 'assigned':
      return 'planned'
    case 'at_pickup':
    case 'loaded':
    case 'port_exited':
      return 'heading_to_pickup'
    case 'arrived':
      return 'in_transit'
    case 'planned':
    case 'heading_to_pickup':
    case 'in_transit':
    case 'at_yard':
    case 'delivered':
    case 'completed':
      return status
    default:
      return null
  }
}

export function getTransportTripStatusLabel(
  status: TransportTripStatus | string,
  options?: { pickupIsPort?: boolean }
): string {
  if (status === 'port_exited' && options?.pickupIsPort) {
    return t('خرجت الشحنة من الميناء')
  }
  return t(TRANSPORT_TRIP_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? String(status))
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
    case 'at_yard':
      return 'info'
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
  'at_yard',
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
  'at_yard',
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

export const TRIP_MISSING_ASSIGNMENT_MESSAGE = 'يجب تعيين سائق ومركبة قبل بدء التنفيذ.'

/** Blocks delivered → completed until POD is finalized (إثبات التسليم). */
export const TRIP_MISSING_DELIVERY_PROOF_MESSAGE =
  'يجب إثبات تسليم الشحنة قبل إكمال النقل.'

export const TRIP_MISSING_DELIVERY_PROOF_WARNING = 'اثبات تسليم الشحنة'

/** Next V1 status in the happy-path flow, or null if terminal/unknown. */
export function getNextTripStatus(
  current: TransportTripStatus | string
): TransportTripStatus | null {
  const active = toActiveTripFlowStatus(current)
  if (!active) return null
  const idx = TRANSPORT_TRIP_STATUS_FLOW.indexOf(active)
  if (idx < 0 || idx >= TRANSPORT_TRIP_STATUS_FLOW.length - 1) return null
  return TRANSPORT_TRIP_STATUS_FLOW[idx + 1]
}

/**
 * Next status the officer can send through the transition API.
 * Assignment is planning data — never send `assigned`.
 * Historical retired statuses jump forward to the next V1 status.
 */
export function getExecutableNextStatus(
  current: TransportTripStatus | string,
  destinationType?: string | null
): TransportTripStatus | null {
  switch (current) {
    case 'planned':
    case 'assigned':
      return 'heading_to_pickup'
    case 'heading_to_pickup':
    case 'at_pickup':
    case 'loaded':
    case 'port_exited':
      // Port → Yard has no in-transit step.
      return isYardDestinationType(destinationType) ? 'at_yard' : 'in_transit'
    case 'in_transit':
    case 'arrived':
      // Handing an empty back has no customer-delivery step.
      if (destinationType === 'empty_return') return 'completed'
      return isYardDestinationType(destinationType) ? 'at_yard' : 'delivered'
    case 'at_yard':
    case 'delivered':
      return 'completed'
    default:
      return null
  }
}

/** Action label for the single next-step transition button. */
export function getTripTransitionActionLabel(
  nextStatus: TransportTripStatus | string,
  options?: { pickupIsPort?: boolean; destinationType?: string | null }
): string {
  switch (nextStatus) {
    case 'heading_to_pickup':
      return t('بدء التوجه للاستلام')
    case 'in_transit':
      return t('تأكيد أن الشحنة في الطريق')
    case 'at_yard':
      return t('تأكيد الوصول للساحة')
    case 'delivered':
      return t('تأكيد الوصول للعميل')
    case 'completed':
      if (options?.destinationType === 'empty_return') return t('تأكيد تسليم الفارغ')
      return options?.destinationType === 'company_yard' ||
        options?.destinationType === 'external_yard'
        ? t('إكمال حركة الساحة')
        : t('إكمال النقل')
    default:
      return getTransportTripStatusLabel(nextStatus, options)
  }
}

function isYardDestinationType(destinationType?: string | null): boolean {
  return destinationType === 'company_yard' || destinationType === 'external_yard'
}

/** Short operational hint shown under the next-status title. */
export function getTripTransitionHint(
  nextStatus: TransportTripStatus | string,
  options?: { destinationType?: string | null }
): string | null {
  switch (nextStatus) {
    case 'heading_to_pickup':
      return t('سجّل بدء توجّه السائق إلى موقع الاستلام')
    case 'in_transit':
      return t('سجل وقت مغادرة الشحنة من موقع الاستلام')
    case 'at_yard':
      return t('أكد وصول الحاوية إلى الساحة — هذا ليس تسليماً للعميل')
    case 'delivered':
      return t('أكد وصول الشحنة إلى العميل')
    case 'completed':
      if (options?.destinationType === 'empty_return') {
        return t('سجّل تسليم الفارغ — يُسجَّل الإرجاع بهذا الوقت، ويُرفع الإثبات لاحقاً من صفحة الفوارغ')
      }
      return isYardDestinationType(options?.destinationType)
        ? t('أكمل حركة الساحة — الحاوية تبقى في الساحة وليست تسليماً للعميل')
        : t('أكمل النقل بعد إثبات تسليم الشحنة')
    default:
      return null
  }
}
