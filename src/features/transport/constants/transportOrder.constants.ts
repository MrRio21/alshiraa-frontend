import type { TransportOrderStatus } from '../types/transportOrder.type'
import type { TransportExecutionType } from '../types/transportRequest.type'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

export const TRANSPORT_ORDER_STATUS_OPTIONS = [
  { value: 'draft' as const, label: 'مسودة' },
  { value: 'ready' as const, label: 'جاهز' },
  { value: 'assigned' as const, label: 'معيّن' },
  { value: 'in_progress' as const, label: 'قيد التنفيذ' },
  { value: 'completed' as const, label: 'مكتمل' },
  { value: 'cancelled' as const, label: 'ملغى' },
]

export const TRANSPORT_ORDER_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  ...TRANSPORT_ORDER_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
]

export const TRANSPORT_EXECUTION_TYPE_OPTIONS = [
  { value: 'company' as const, label: 'أسطول الشركة' },
  { value: 'external' as const, label: 'ناقل خارجي' },
]

export const TRANSPORT_ORDER_SORT_OPTIONS = [
  { value: 'created_at', label: 'تاريخ الإنشاء' },
  { value: 'order_number', label: 'رقم الأمر' },
  { value: 'status', label: 'حالة الأمر' },
  { value: 'customer_price', label: 'سعر العميل' },
]

export function getTransportOrderStatusLabel(status: TransportOrderStatus | string): string {
  return TRANSPORT_ORDER_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? String(status)
}

export function getTransportOrderStatusVariant(status: TransportOrderStatus | string): BadgeVariant {
  switch (status) {
    case 'draft':
      return 'neutral'
    case 'ready':
      return 'info'
    case 'assigned':
      return 'navy'
    case 'in_progress':
      return 'warning'
    case 'completed':
      return 'success'
    case 'cancelled':
      return 'danger'
    default:
      return 'neutral'
  }
}

export function getTransportExecutionTypeLabel(type: TransportExecutionType | string): string {
  return TRANSPORT_EXECUTION_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? String(type)
}
