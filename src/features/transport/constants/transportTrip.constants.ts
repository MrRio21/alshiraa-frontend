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
  { value: 'planned' as const, label: 'مخططة' },
  { value: 'assigned' as const, label: 'معيّنة' },
  { value: 'heading_to_pickup' as const, label: 'في الطريق للتحميل' },
  { value: 'at_pickup' as const, label: 'في موقع التحميل' },
  { value: 'loaded' as const, label: 'تم التحميل' },
  { value: 'port_exited' as const, label: 'خرجت من الميناء' },
  { value: 'in_transit' as const, label: 'في الطريق' },
  { value: 'arrived' as const, label: 'وصلت' },
  { value: 'delivered' as const, label: 'تم التسليم' },
  { value: 'completed' as const, label: 'مكتملة' },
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

export function getTransportTripStatusLabel(status: TransportTripStatus | string): string {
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

export const TRIP_TERMINAL_STATUSES: TransportTripStatus[] = ['completed', 'cancelled']

/** Next status in the happy-path flow, or null if terminal/unknown. */
export function getNextTripStatus(
  current: TransportTripStatus | string
): TransportTripStatus | null {
  const idx = TRANSPORT_TRIP_STATUS_FLOW.indexOf(current as TransportTripStatus)
  if (idx < 0 || idx >= TRANSPORT_TRIP_STATUS_FLOW.length - 1) return null
  return TRANSPORT_TRIP_STATUS_FLOW[idx + 1]
}

/** Action label for the single next-step transition button. */
export function getTripTransitionActionLabel(
  nextStatus: TransportTripStatus | string
): string {
  switch (nextStatus) {
    case 'assigned':
      return 'تعيين (عبر زر التعيين)'
    case 'heading_to_pickup':
      return 'بدء التوجه للتحميل'
    case 'at_pickup':
      return 'الوصول لموقع التحميل'
    case 'loaded':
      return 'تأكيد التحميل'
    case 'port_exited':
      return 'تأكيد الخروج من الميناء'
    case 'in_transit':
      return 'بدء النقل'
    case 'arrived':
      return 'تأكيد الوصول'
    case 'delivered':
      return 'تأكيد التسليم'
    case 'completed':
      return 'إكمال الرحلة'
    default:
      return `الانتقال إلى: ${getTransportTripStatusLabel(nextStatus)}`
  }
}
