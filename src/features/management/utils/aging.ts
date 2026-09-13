
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

const MINUTES_PER_HOUR = 60
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR

function pluralizeAr(count: number, forms: { one: string; two: string; few: string; many: string }) {
  if (count === 1) return forms.one
  if (count === 2) return forms.two
  if (count >= 3 && count <= 10) return `${count} ${forms.few}`
  return `${count} ${forms.many}`
}

function formatDays(days: number) {
  return pluralizeAr(days, {
    one: t('يوم واحد'),
    two: t('يومان'),
    few: t('أيام'),
    many: t('يوم'),
  })
}

function formatHours(hours: number) {
  return pluralizeAr(hours, {
    one: t('ساعة واحدة'),
    two: t('ساعتان'),
    few: t('ساعات'),
    many: t('ساعة'),
  })
}

function formatMinutes(minutes: number) {
  return pluralizeAr(minutes, {
    one: t('دقيقة واحدة'),
    two: t('دقيقتان'),
    few: t('دقائق'),
    many: t('دقيقة'),
  })
}

/**
 * Formats factual elapsed minutes into readable Arabic duration.
 * This is elapsed time, not an SLA judgement.
 */
export function formatAgeMinutes(minutes: number | null | undefined): string {
  if (minutes == null || Number.isNaN(minutes) || minutes < 0) return '—'
  const total = Math.round(minutes)
  if (total < 1) return t('أقل من دقيقة')

  const days = Math.floor(total / MINUTES_PER_DAY)
  const hours = Math.floor((total % MINUTES_PER_DAY) / MINUTES_PER_HOUR)
  const mins = total % MINUTES_PER_HOUR

  const parts: string[] = []
  if (days > 0) parts.push(formatDays(days))
  if (hours > 0) parts.push(formatHours(hours))
  if (mins > 0 && days === 0) parts.push(formatMinutes(mins))
  if (parts.length === 0) return formatMinutes(total)

  return parts.join(' و')
}

export function formatGeneratedAt(iso: string | null | undefined): string {
  if (!iso) return '—'
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleString(getDateLocale())
}
