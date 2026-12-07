
import { t } from '@/i18n/t'

/** Display-only stay duration. Fee amounts always come from the backend exit response. */
import { getDateLocale } from '@/i18n/locale'
export function formatYardStayDuration(
  enteredAt: string | null | undefined,
  exitedAt?: string | null
): string {
  if (!enteredAt) return '—'
  const start = new Date(enteredAt)
  const end = exitedAt ? new Date(exitedAt) : new Date()
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '—'

  const ms = Math.max(0, end.getTime() - start.getTime())
  const totalHours = Math.floor(ms / 3_600_000)
  const days = Math.floor(totalHours / 24)
  const hours = totalHours % 24

  if (days === 0 && hours === 0) return t('أقل من ساعة')
  if (days === 0) return hours === 1 ? t('ساعة واحدة') : `${hours} ساعة`
  if (hours === 0) return days === 1 ? t('يوم واحد') : `${days} يوم`
  return `${days} يوم و ${hours} ساعة`
}

export function formatYardDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(getDateLocale())
}

export function formatYardDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(getDateLocale())
}

export function formatYardMoney(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) return '—'
  return `${Number(value).toLocaleString(getDateLocale())} ر.س`
}

/**
 * Backend timestamp (UTC ISO) → value for <input type="datetime-local">, in the
 * user's local time. Slicing the string would show UTC (3h off in Saudi Arabia).
 */
export function toDateTimeLocalValue(value?: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.length >= 16 ? value.slice(0, 16) : value
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * <input type="datetime-local"> value (local time, no zone) → UTC ISO string for
 * the API. Sending the bare value would make the server read it as UTC.
 */
export function localInputToIso(value?: string | null): string | null {
  const trimmed = value?.trim()
  if (!trimmed) return null
  const date = new Date(trimmed)
  return Number.isNaN(date.getTime()) ? trimmed : date.toISOString()
}

export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}
