import { getDateLocale } from '@/i18n/locale'

/** Always two decimals, so figures in a column line up digit under digit. */
export function formatAmount(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  const n = typeof value === 'string' ? Number(value) : value
  if (Number.isNaN(n)) return String(value)
  return n.toLocaleString(getDateLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
