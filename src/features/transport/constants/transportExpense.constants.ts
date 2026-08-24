import type { TransportExpenseStatus } from '../types/transportExpense.type'

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

export const TRANSPORT_EXPENSE_PERMISSIONS = {
  index: 'transport-expenses.index',
  store: 'transport-expenses.store',
  show: 'transport-expenses.show',
  update: 'transport-expenses.update',
  destroy: 'transport-expenses.destroy',
  approve: 'transport-expenses.approve',
  cancel: 'transport-expenses.cancel',
} as const


export const TRANSPORT_EXPENSE_STATUS_OPTIONS = [
  { value: 'pending' as const, label: 'معلّق' },
  { value: 'approved' as const, label: 'معتمد' },
  { value: 'cancelled' as const, label: 'ملغى' },
]

export const TRANSPORT_EXPENSE_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  ...TRANSPORT_EXPENSE_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
]

/** Common expense type suggestions (free-string field on Backend). */
export const TRANSPORT_EXPENSE_TYPE_SUGGESTIONS = [
  { value: 'fuel', label: 'وقود' },
  { value: 'loading', label: 'تحميل' },
  { value: 'waiting', label: 'انتظار' },
  { value: 'road_fee', label: 'رسوم طريق' },
  { value: 'parking', label: 'مواقف' },
  { value: 'maintenance', label: 'صيانة' },
  { value: 'other', label: 'أخرى' },
]

export function getTransportExpenseStatusLabel(status: TransportExpenseStatus | string): string {
  return TRANSPORT_EXPENSE_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? String(status)
}

export function getTransportExpenseStatusVariant(
  status: TransportExpenseStatus | string
): BadgeVariant {
  switch (status) {
    case 'pending':
      return 'warning'
    case 'approved':
      return 'success'
    case 'cancelled':
      return 'danger'
    default:
      return 'neutral'
  }
}
