import { t } from '@/i18n/t'
import type { DriverCompensationType, EmployeeStatus, TerminationReason } from '../types/hr.types'

export const EMPLOYEE_STATUS_OPTIONS: Array<{ value: EmployeeStatus; label: string }> = [
  { value: 'active', label: 'على رأس العمل' },
  { value: 'terminated', label: 'منتهي الخدمة' },
]

export const TERMINATION_REASON_OPTIONS: Array<{ value: TerminationReason; label: string }> = [
  { value: 'resignation', label: 'استقالة' },
  { value: 'dismissal', label: 'إقالة' },
  { value: 'contract_end', label: 'انتهاء العقد' },
]

export function getTerminationReasonLabel(reason: TerminationReason | null | undefined): string {
  if (!reason) return '—'
  return t(TERMINATION_REASON_OPTIONS.find((o) => o.value === reason)?.label ?? reason)
}

/** Every label, so an older «رد سائق فقط» driver still reads correctly. */
const DRIVER_COMPENSATION_LABELS: Array<{ value: DriverCompensationType; label: string }> = [
  { value: 'salary', label: 'راتب فقط' },
  { value: 'salary_and_trip_allowance', label: 'راتب + رد سائق' },
  { value: 'trip_allowance', label: 'رد سائق فقط' },
]

/** What HR can pick: salary only, or salary + رد سائق (the API no longer accepts «رد سائق فقط»). */
export const DRIVER_COMPENSATION_OPTIONS = DRIVER_COMPENSATION_LABELS.filter((o) => o.value !== 'trip_allowance')

/** Filter presets for "expiring soon" (days ahead; expired documents are included). */
export const EXPIRY_FILTER_OPTIONS = [
  { value: '', label: 'الكل' },
  { value: '30', label: 'تنتهي خلال 30 يوم' },
  { value: '60', label: 'تنتهي خلال 60 يوم' },
  { value: '90', label: 'تنتهي خلال 90 يوم' },
]

export function getEmployeeStatusLabel(status: EmployeeStatus): string {
  return t(EMPLOYEE_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status)
}

export function getCompensationLabel(type: DriverCompensationType | null | undefined): string {
  if (!type) return '—'
  return t(DRIVER_COMPENSATION_LABELS.find((o) => o.value === type)?.label ?? type)
}

export function compensationNeedsSalary(type: DriverCompensationType | '' | null | undefined): boolean {
  return type === 'salary' || type === 'salary_and_trip_allowance'
}

export function formatSalary(amount: string | null | undefined, currency = 'SAR'): string {
  if (amount == null || amount === '') return '—'
  return `${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${currency}`
}

/** Turns "" into null so optional fields are cleared rather than sent as empty strings. */
export function nullIfEmpty<T extends string | null | undefined>(value: T): string | null {
  return value == null || value === '' ? null : value
}
