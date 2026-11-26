import { t } from '@/i18n/t'

/** Same window as the backend reminder (TransportContainerReturnReminderService::DUE_SOON_DAYS). */
export const RETURN_DUE_SOON_DAYS = 3

export type ReturnUrgency = 'overdue' | 'due_soon' | 'normal'

/** YYYY-MM-DD read as a local calendar date (not UTC midnight). */
export function parseCalendarDate(value: string): Date | null {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

/** Signed whole days from today to the deadline (negative = overdue). */
export function daysUntilReturn(date: string, today: Date = new Date()): number | null {
  const deadline = parseCalendarDate(date)
  if (!deadline) return null
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((deadline.getTime() - start.getTime()) / 86_400_000)
}

/** Amber when 3 days or fewer are left (today included), red once passed. */
export function returnUrgency(daysLeft: number | null): ReturnUrgency {
  if (daysLeft === null) return 'normal'
  if (daysLeft < 0) return 'overdue'
  if (daysLeft <= RETURN_DUE_SOON_DAYS) return 'due_soon'
  return 'normal'
}

export function returnRemainingLabel(daysLeft: number): string {
  if (daysLeft < 0) {
    const late = Math.abs(daysLeft)
    if (late === 1) return t('متأخر يوم')
    if (late === 2) return t('متأخر يومين')
    return `${t('متأخر')} ${late} ${t('أيام')}`
  }
  if (daysLeft === 0) return t('اليوم آخر يوم')
  if (daysLeft === 1) return t('متبقي يوم')
  if (daysLeft === 2) return t('متبقي يومان')
  return `${t('متبقي')} ${daysLeft} ${t('أيام')}`
}
