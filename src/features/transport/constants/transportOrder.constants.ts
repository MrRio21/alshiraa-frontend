import {
  TransportBillingStatus,
  TransportExecutionType,
  TransportOrderPriority,
  TransportOrderStatus,
  TransportScope,
  type TransportBillingBlockerCode,
} from '../types/transportOrder.type'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

export const TRANSPORT_ORDER_STATUS_OPTIONS = [
  { value: TransportOrderStatus.Draft, label: 'مسودة' },
  { value: TransportOrderStatus.Ready, label: 'جاهز' },
  { value: TransportOrderStatus.Assigned, label: 'معيّن' },
  { value: TransportOrderStatus.InProgress, label: 'قيد التنفيذ' },
  { value: TransportOrderStatus.Completed, label: 'مكتمل' },
  { value: TransportOrderStatus.Cancelled, label: 'ملغى' },
] as const

export const TRANSPORT_ORDER_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  ...TRANSPORT_ORDER_STATUS_OPTIONS.map((o) => ({ value: String(o.value), label: o.label })),
] as const

export const TRANSPORT_BILLING_STATUS_OPTIONS = [
  { value: TransportBillingStatus.NotReady, label: 'غير جاهز للفوترة' },
  { value: TransportBillingStatus.Ready, label: 'جاهز للفوترة' },
  { value: TransportBillingStatus.Invoiced, label: 'تمت الفوترة' },
] as const

export const TRANSPORT_BILLING_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع حالات الفوترة' },
  ...TRANSPORT_BILLING_STATUS_OPTIONS.map((o) => ({ value: String(o.value), label: o.label })),
] as const

export const TRANSPORT_EXECUTION_TYPE_OPTIONS = [
  { value: TransportExecutionType.Company, label: 'أسطول الشركة' },
  { value: TransportExecutionType.ExternalCarrier, label: 'ناقل خارجي' },
] as const

export const TRANSPORT_EXECUTION_TYPE_FILTER_OPTIONS = [
  { value: '', label: 'جميع أنواع التنفيذ' },
  ...TRANSPORT_EXECUTION_TYPE_OPTIONS.map((o) => ({ value: String(o.value), label: o.label })),
] as const

export const TRANSPORT_SCOPE_OPTIONS = [
  { value: TransportScope.Internal, label: 'داخلي' },
  { value: TransportScope.External, label: 'خارجي' },
] as const

export const TRANSPORT_ORDER_PRIORITY_OPTIONS = [
  { value: TransportOrderPriority.Normal, label: 'عادي' },
  { value: TransportOrderPriority.High, label: 'مرتفع' },
  { value: TransportOrderPriority.Urgent, label: 'عاجل' },
] as const

export const TRANSPORT_ORDER_SORT_OPTIONS = [
  { value: 'created_at', label: 'تاريخ الإنشاء' },
  { value: 'order_number', label: 'رقم الطلب' },
  { value: 'status', label: 'حالة الطلب' },
  { value: 'billing_status', label: 'جاهزية الفوترة' },
  { value: 'required_pickup_at', label: 'موعد التحميل' },
  { value: 'required_delivery_at', label: 'موعد التسليم' },
  { value: 'customer_price', label: 'سعر العميل' },
] as const

export const TRANSPORT_BILLING_BLOCKER_LABELS: Record<TransportBillingBlockerCode, string> = {
  order_cancelled: 'الطلب ملغى',
  order_not_completed: 'الطلب غير مكتمل',
  already_invoiced: 'تمت الفوترة مسبقاً',
  customer_price_missing: 'سعر العميل غير محدد',
  no_delivered_trip: 'لا توجد رحلة مسلّمة',
  active_trips_exist: 'توجد رحلات نشطة',
  pod_missing: 'إثبات التسليم (POD) مفقود',
  pod_pdf_missing: 'ملف PDF لإثبات التسليم مفقود',
  pending_expenses: 'توجد مصروفات معلّقة',
}

export function getTransportOrderStatusLabel(status: TransportOrderStatus): string {
  return TRANSPORT_ORDER_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? `#${status}`
}

export function getTransportOrderStatusVariant(status: TransportOrderStatus): BadgeVariant {
  switch (status) {
    case TransportOrderStatus.Draft:
      return 'neutral'
    case TransportOrderStatus.Ready:
      return 'info'
    case TransportOrderStatus.Assigned:
      return 'navy'
    case TransportOrderStatus.InProgress:
      return 'warning'
    case TransportOrderStatus.Completed:
      return 'success'
    case TransportOrderStatus.Cancelled:
      return 'danger'
    default:
      return 'neutral'
  }
}

export function getTransportBillingStatusLabel(status: TransportBillingStatus): string {
  return TRANSPORT_BILLING_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? `#${status}`
}

export function getTransportBillingStatusVariant(status: TransportBillingStatus): BadgeVariant {
  switch (status) {
    case TransportBillingStatus.Ready:
      return 'success'
    case TransportBillingStatus.Invoiced:
      return 'navy'
    default:
      return 'warning'
  }
}

export function getTransportExecutionTypeLabel(type: TransportExecutionType): string {
  return TRANSPORT_EXECUTION_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? `#${type}`
}

export function getTransportScopeLabel(scope: TransportScope): string {
  return TRANSPORT_SCOPE_OPTIONS.find((o) => o.value === scope)?.label ?? `#${scope}`
}

export function getTransportOrderPriorityLabel(priority: TransportOrderPriority): string {
  return TRANSPORT_ORDER_PRIORITY_OPTIONS.find((o) => o.value === priority)?.label ?? `#${priority}`
}

export function getBillingBlockerLabel(code: string): string {
  return (
    TRANSPORT_BILLING_BLOCKER_LABELS[code as TransportBillingBlockerCode] ??
    code.replace(/_/g, ' ')
  )
}
