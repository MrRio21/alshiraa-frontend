import type {
  TransportExecutionType,
  TransportOrderStatus,
} from '../types/transportOrder.type'
import { t } from '@/i18n/t'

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

export const TRANSPORT_ORDER_SOURCE_OPTIONS = [
  { value: 'shipment_queue' as const, label: 'قائمة عمل النقل' },
  { value: 'transport_request' as const, label: 'مسار سابق' },
]

export const TRANSPORT_LOCATION_TYPE_OPTIONS = [
  { value: 0, label: 'ميناء' },
  { value: 1, label: 'محطة' },
  { value: 2, label: 'مستودع' },
  { value: 3, label: 'موقع عميل' },
  { value: 4, label: 'ساحة' },
  { value: 5, label: 'أخرى' },
]

export const TRANSPORT_ORDER_PERMISSIONS = {
  index: 'transport-orders.index',
  show: 'transport-orders.show',
  store: 'transport-orders.store',
  update: 'transport-orders.update',
  cancel: 'transport-orders.cancel',
  assign: 'transport-orders.assign',
  costSummary: 'transport-orders.cost-summary',
  billingReadiness: 'transport-orders.billing-readiness',
  /** Managers / admins: invoice before every empty is back with its proof. */
  emptyReturnOverride: 'transport-orders.empty-return-override',
} as const

export const TRANSPORT_ORDER_CONTAINER_PERMISSIONS = {
  index: 'transport-order-containers.index',
  store: 'transport-order-containers.store',
  update: 'transport-order-containers.update',
  price: 'transport-order-containers.price',
  destroy: 'transport-order-containers.destroy',
  progressShow: 'transport-order-container-progress.show',
} as const

/** Backend accepts either the dedicated price permission or full container update. */
export const TRANSPORT_ORDER_CONTAINER_PRICE_PERMISSIONS = [
  TRANSPORT_ORDER_CONTAINER_PERMISSIONS.price,
  TRANSPORT_ORDER_CONTAINER_PERMISSIONS.update,
] as const

export const TRANSPORT_ORDER_SORT_OPTIONS = [
  { value: 'created_at', label: 'تاريخ الإنشاء' },
  { value: 'order_number', label: 'رقم الأمر' },
  { value: 'status', label: 'حالة الأمر' },
  { value: 'priority', label: 'الأولوية' },
]

export function getTransportOrderStatusLabel(status: TransportOrderStatus | string): string {
  return t(TRANSPORT_ORDER_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? String(status))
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
  return t(TRANSPORT_EXECUTION_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? String(type))
}

export function getTransportLocationTypeLabel(
  type: number | string | null | undefined,
  fallback?: string | null
): string {
  if (fallback?.trim()) return fallback
  if (type == null || type === '') return '—'
  const numeric = typeof type === 'number' ? type : Number.parseInt(String(type), 10)
  if (!Number.isNaN(numeric)) {
    return t(TRANSPORT_LOCATION_TYPE_OPTIONS.find((option) => option.value === numeric)?.label ?? String(type))
  }
  return String(type)
}

export function getTransportOrderSourceLabel(source: string | null | undefined): string {
  if (!source) return '—'
  return t(TRANSPORT_ORDER_SOURCE_OPTIONS.find((option) => option.value === source)?.label ?? source)
}

/** Order priority — stored as an integer on transport_orders.priority. */
export const TRANSPORT_ORDER_PRIORITY_OPTIONS = [
  { value: 0, label: 'عادي' },
  { value: 1, label: 'مرتفع' },
  { value: 2, label: 'عاجل' },
] as const

export function getTransportOrderPriorityLabel(priority: number | null | undefined): string {
  const option = TRANSPORT_ORDER_PRIORITY_OPTIONS.find((o) => o.value === (priority ?? 0))
  return t(option?.label ?? String(priority))
}
