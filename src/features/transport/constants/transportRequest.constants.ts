import type {
  TransportRequestPriority,
  TransportRequestStatus,
} from '../types/transportRequest.type'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

export const TRANSPORT_REQUEST_STATUS_OPTIONS = [
  { value: 'new' as const, label: 'جديد' },
  { value: 'accepted' as const, label: 'مقبول' },
  { value: 'planned' as const, label: 'مخطط' },
  { value: 'in_progress' as const, label: 'قيد التنفيذ' },
  { value: 'completed' as const, label: 'مكتمل' },
  { value: 'cancelled' as const, label: 'ملغى' },
]

export const TRANSPORT_REQUEST_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  ...TRANSPORT_REQUEST_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
]

export const TRANSPORT_REQUEST_PRIORITY_OPTIONS = [
  { value: 'normal' as const, label: 'عادي' },
  { value: 'high' as const, label: 'مرتفع' },
  { value: 'urgent' as const, label: 'عاجل' },
]

export function getTransportRequestStatusLabel(status: TransportRequestStatus | string): string {
  return TRANSPORT_REQUEST_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? String(status)
}

export function getTransportRequestStatusVariant(
  status: TransportRequestStatus | string
): BadgeVariant {
  switch (status) {
    case 'new':
      return 'info'
    case 'accepted':
      return 'navy'
    case 'planned':
      return 'warning'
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

export function getTransportRequestPriorityLabel(
  priority: TransportRequestPriority | string
): string {
  return (
    TRANSPORT_REQUEST_PRIORITY_OPTIONS.find((o) => o.value === priority)?.label ?? String(priority)
  )
}
