import { getDateLocale } from '@/i18n/locale'

/** Company operational timezone. Use this constant — do not scatter timezone literals. */
export const BUSINESS_TIME_ZONE = 'Asia/Riyadh'

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const

const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

const CALENDAR_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/

/** Activity / API fields that are calendar dates, never instants. */
export const DATE_ONLY_FIELD_NAMES = new Set([
  'container_return_date',
  'return_due_date',
  'return_due_at',
  'requested_until',
  'confirmed_until',
  'returned_on',
  'empty_returned_on',
  'expected_arrival_date',
])

export interface BusinessDateTimeParts {
  year: string
  month: string
  day: string
  hour: string
  minute: string
  isoDate: string
}

function pad2(value: number | string): string {
  return String(value).padStart(2, '0')
}

function isArabicLocale(locale?: string | null): boolean {
  const resolved = locale ?? getDateLocale()
  return resolved.toLowerCase().startsWith('ar')
}

function monthName(month: number, locale?: string | null): string {
  const names = isArabicLocale(locale) ? ARABIC_MONTHS : ENGLISH_MONTHS
  return names[month - 1] ?? pad2(month)
}

function formatDayMonth(year: string, month: string, day: string, locale?: string | null): string {
  const monthNumber = Number(month)
  const dayNumber = Number(day)
  if (!monthNumber || !dayNumber || !year) return `${year}-${month}-${day}`
  return `${dayNumber} ${monthName(monthNumber, locale)}`
}

/** True when the value is a YYYY-MM-DD calendar date with no time component. */
export function isCalendarDateOnly(value: string | null | undefined): boolean {
  if (!value) return false
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
}

/**
 * Extract the intended YYYY-MM-DD calendar date without timezone conversion.
 * Used for DATE-only fields and legacy `return_due_at` (UTC midnight of that date).
 */
export function calendarDateFromValue(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed) return null
  const match = trimmed.match(CALENDAR_DATE_RE)
  if (!match) return null
  return `${match[1]}-${match[2]}-${match[3]}`
}

function normalizeIsoInstant(value: string): string {
  return value.trim().replace(/(\.\d{3})\d+(?=Z|[+-]\d{2}:?\d{2}|$)/, '$1')
}

/** Parse an API timestamp as an instant. Date-only strings are not instants. */
export function parseInstant(value: string | null | undefined): Date | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed || isCalendarDateOnly(trimmed)) return null
  const parsed = new Date(normalizeIsoInstant(trimmed))
  if (Number.isNaN(parsed.getTime())) return null
  return parsed
}

export function businessDateTimeParts(instant: Date): BusinessDateTimeParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    calendar: 'gregory',
    numberingSystem: 'latn',
  })
  const parts = formatter.formatToParts(instant)
  const read = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? ''

  let hourNumber = Number(read('hour'))
  if (hourNumber === 24) hourNumber = 0

  const year = read('year')
  const month = pad2(read('month'))
  const day = pad2(read('day'))

  return {
    year,
    month,
    day,
    hour: pad2(hourNumber),
    minute: pad2(read('minute')),
    isoDate: `${year}-${month}-${day}`,
  }
}

/** Today's calendar date in Asia/Riyadh, independent of the device timezone. */
export function todayDateOnly(now: Date = new Date()): string {
  return businessDateTimeParts(now).isoDate
}

export function formatCalendarDate(
  value: string | null | undefined,
  locale?: string | null
): string {
  const iso = calendarDateFromValue(value)
  if (!iso) return '—'
  const [year, month, day] = iso.split('-')
  return formatDayMonth(year, month, day, locale)
}

function formatPartsDate(parts: BusinessDateTimeParts, locale?: string | null): string {
  return formatDayMonth(parts.year, parts.month, parts.day, locale)
}

function formatPartsTime(parts: BusinessDateTimeParts): string {
  return `${parts.hour}:${parts.minute}`
}

/**
 * Format an ERP operational timestamp's calendar date in Asia/Riyadh.
 * Date-only values are rendered as calendar dates and are never timezone-shifted.
 */
export function formatBusinessDate(
  value: string | null | undefined,
  locale?: string | null
): string {
  if (!value) return '—'
  if (isCalendarDateOnly(value) || !parseInstant(value)) {
    return formatCalendarDate(value, locale)
  }
  const instant = parseInstant(value)
  if (!instant) return '—'
  return formatPartsDate(businessDateTimeParts(instant), locale)
}

/**
 * Format an ERP operational timestamp's clock time in Asia/Riyadh.
 * Date-only values have no clock time.
 */
export function formatBusinessTime(value: string | null | undefined): string {
  const instant = parseInstant(value)
  if (!instant) return '—'
  return formatPartsTime(businessDateTimeParts(instant))
}

/**
 * Format date and time from the same Asia/Riyadh interpretation of one instant.
 * Date-only values stay calendar dates (no invented time).
 */
export function formatBusinessDateTime(
  value: string | null | undefined,
  locale?: string | null
): string {
  if (!value) return '—'
  const instant = parseInstant(value)
  if (!instant) return formatCalendarDate(value, locale)
  const parts = businessDateTimeParts(instant)
  return `${formatPartsDate(parts, locale)} ${formatPartsTime(parts)}`
}

/**
 * Prefer `return_due_date`. Fall back to legacy `return_due_at` by extracting the
 * intended calendar date (UTC midnight of that date) — never convert to Saudi time.
 */
export function resolveReturnDueDate(source: {
  return_due_date?: string | null
  return_due_at?: string | null
} | null | undefined): string | null {
  if (!source) return null
  return calendarDateFromValue(source.return_due_date) ?? calendarDateFromValue(source.return_due_at)
}

export function isDateOnlyField(field: string | null | undefined): boolean {
  if (!field) return false
  return DATE_ONLY_FIELD_NAMES.has(field)
}

/** Saudi Arabia keeps UTC+03:00 all year (no daylight saving). */
const BUSINESS_UTC_OFFSET = '+03:00'

/** An API instant as a `datetime-local` value in Asia/Riyadh, whatever the device timezone. */
export function toBusinessDatetimeLocal(value: string | null | undefined): string {
  const instant = parseInstant(value)
  if (!instant) return ''
  const parts = businessDateTimeParts(instant)
  return `${parts.isoDate}T${parts.hour}:${parts.minute}`
}

/** A `datetime-local` value read as Asia/Riyadh time, as an ISO instant with its offset. */
export function businessDatetimeLocalToIso(value: string): string | null {
  const trimmed = value.trim()
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) return null
  return `${trimmed}:00${BUSINESS_UTC_OFFSET}`
}
