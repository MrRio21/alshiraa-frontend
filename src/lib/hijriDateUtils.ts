/**
 * Converts a Gregorian date (YYYY-MM-DD) to Hijri (YYYY-MM-DD)
 * using the Umm al-Qura calendar (official in Saudi Arabia).
 */
export function gregorianToHijriIso(dateStr?: string | null): string {
  if (!dateStr?.trim()) return ''

  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return ''

  const [, yearStr, monthStr, dayStr] = match
  const date = new Date(Number(yearStr), Number(monthStr) - 1, Number(dayStr))
  if (Number.isNaN(date.getTime())) return ''

  const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date)

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value

  const hy = get('year')
  const hm = get('month')
  const hd = get('day')
  if (!hy || !hm || !hd) return ''

  return `${hy}-${hm.padStart(2, '0')}-${hd.padStart(2, '0')}`
}

export function normalizeHijriDate(value?: string | null): string {
  if (!value?.trim()) return ''
  return value.trim().replace(/\//g, '-')
}

/** Prefer API value; fall back to converting the paired Gregorian date. */
export function resolveHijriDate(
  hijriValue?: string | null,
  gregorianValue?: string | null
): string {
  const normalized = normalizeHijriDate(hijriValue)
  if (normalized) return normalized
  return gregorianToHijriIso(gregorianValue)
}
