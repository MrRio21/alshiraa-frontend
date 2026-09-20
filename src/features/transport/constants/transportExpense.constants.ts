import type { TransportExpenseStatus } from '../types/transportExpense.type'
import { t } from '@/i18n/t'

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
  { value: 'pending' as const, label: 'قيد المراجعة' },
  { value: 'approved' as const, label: 'معتمد' },
  { value: 'cancelled' as const, label: 'ملغي' },
]

export const TRANSPORT_EXPENSE_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'جميع الحالات' },
  ...TRANSPORT_EXPENSE_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
]

/** Backend `TransportExpenseClassification::internalValues()` — required on internal trips. */
export const INTERNAL_TRANSPORT_EXPENSE_TYPES = [
  { value: 'fuel', label: 'وقود' },
  { value: 'loading', label: 'تحميل' },
  { value: 'waiting', label: 'انتظار' },
  { value: 'road_fee', label: 'رسوم طريق' },
  { value: 'parking', label: 'مواقف' },
  { value: 'maintenance', label: 'صيانة' },
  { value: 'other', label: 'أخرى' },
] as const

/** Backend `TransportExpenseClassification::externalValues()` — one carrier purchase per external trip. */
export const CARRIER_PURCHASE_EXPENSE_TYPE = 'carrier_purchase' as const

export const TRANSPORT_EXPENSE_TYPE_SUGGESTIONS = INTERNAL_TRANSPORT_EXPENSE_TYPES.map((option) => ({
  value: option.value,
  label: option.label,
}))

const EXPENSE_TYPE_DISPLAY_ALIASES: Record<string, string> = {
  fuel: 'وقود',
  loading: 'تحميل',
  waiting: 'انتظار',
  road_fee: 'رسوم طريق',
  parking: 'مواقف',
  maintenance: 'صيانة',
  other: 'أخرى',
  carrier_purchase: 'تكلفة الناقل',
  وقود: 'وقود',
  تحميل: 'تحميل',
  انتظار: 'انتظار',
  'رسوم طريق': 'رسوم طريق',
  مواقف: 'مواقف',
  صيانة: 'صيانة',
  أخرى: 'أخرى',
  'تكلفة الناقل': 'تكلفة الناقل',
}

export const EXPENSE_RECEIPT_MAX_BYTES = 5 * 1024 * 1024
export const EXPENSE_RECEIPT_ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'] as const
export const EXPENSE_RECEIPT_ALLOWED_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
] as const
export const EXPENSE_RECEIPT_LIMITS_LABEL = 'PDF / JPG / JPEG / PNG — حتى 5 ميجابايت'

export function getTransportExpenseStatusLabel(status: TransportExpenseStatus | string): string {
  return t(TRANSPORT_EXPENSE_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? '—')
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

export function getTransportExpenseTypeLabel(expenseType: string | null | undefined): string {
  const raw = expenseType?.trim() ?? ''
  if (!raw) return '—'
  return t(EXPENSE_TYPE_DISPLAY_ALIASES[raw] ?? EXPENSE_TYPE_DISPLAY_ALIASES[raw.toLowerCase()] ?? raw)
}
