import { getDateLocale } from '@/i18n/locale'

const DATE_ONLY = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/

const pad = (value: number) => String(value).padStart(2, '0')

/**
 * The one way the system shows a date: day/month/year (25/12/2026).
 * Calendar dates (YYYY-MM-DD) are never shifted by a timezone, a month
 * (YYYY-MM) becomes 12/2026, and a timestamp shows its local date.
 */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—'
  if (typeof value === 'string') {
    const match = value.trim().match(DATE_ONLY)
    if (match) return [match[3], match[2], match[1]].filter(Boolean).join('/')
  }
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}

/** day/month/year and the clock time; a value without a time shows its date only. */
export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—'
  if (typeof value === 'string' && DATE_ONLY.test(value.trim())) return formatDate(value)
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const time = date.toLocaleTimeString(getDateLocale(), { hour: '2-digit', minute: '2-digit' })
  return `${formatDate(date)} ${time}`
}
