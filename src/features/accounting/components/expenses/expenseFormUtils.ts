import { t } from '@/i18n/t'
import { getValidationErrors } from '@/lib/axios'

/** Today as YYYY-MM-DD (local). */
export function today(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Exact cents arithmetic for the totals shown while typing. */
export function toCents(value: string | number): number {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round(number * 100) : 0
}

export function fromCents(cents: number): string {
  return (cents / 100).toFixed(2)
}

/** Server field errors as one map (first message per field). */
export function fieldErrors(error: unknown): Record<string, string> {
  return Object.fromEntries(Object.entries(getValidationErrors(error) ?? {}).map(([field, messages]) => [field, messages[0]]))
}

/** `date` (YYYY-MM-DD) + `days`, or '' for a bad date. */
export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(value.getTime())) return ''
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

/** Where a purchase invoice's suggested due date comes from. */
export function paymentTermsLabel(source: 'contract' | 'supplier' | 'cash', days: number): string {
  if (source === 'contract') return `${t('مدة السداد من عقد الناقل')}: ${days} ${t('يوم')}`
  if (source === 'supplier') return `${t('أيام الائتمان في ملف المورد')}: ${days} ${t('يوم')}`
  return t('لا توجد مدة سداد: مستحقة في نفس يوم الفاتورة')
}

/** What cancelling a service expense does (an invoice issues an automatic reduction note). */
export function cancelHint(expense: { purchase_invoice?: { id: number } | null }): string {
  return expense.purchase_invoice ? t('هيتعمل إشعار تخفيض تلقائي بصافي الفاتورة.') : t('سيُلغى قيده أيضاً.')
}
