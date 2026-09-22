import {
  calendarDateFromValue,
  formatBusinessDateTime,
  todayDateOnly,
} from '@/lib/businessTime'

export {
  BUSINESS_TIME_ZONE,
  calendarDateFromValue,
  formatBusinessDate,
  formatBusinessDateTime,
  formatBusinessTime,
  formatCalendarDate,
  isCalendarDateOnly,
  parseInstant,
  resolveReturnDueDate,
  todayDateOnly,
} from '@/lib/businessTime'

export function dateOnly(value: string | null | undefined): string | null {
  return calendarDateFromValue(value)
}

function toUtcDay(value: string): number | null {
  const iso = calendarDateFromValue(value)
  if (!iso) return null
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return null
  return Date.UTC(year, month - 1, day)
}

export function calendarDaysUntil(
  deadline: string | null | undefined,
  today: string = todayDateOnly()
): number | null {
  const deadlineDay = toUtcDay(deadline ?? '')
  const todayDay = toUtcDay(today)
  if (deadlineDay == null || todayDay == null) return null
  return Math.round((deadlineDay - todayDay) / 86_400_000)
}

export function formatDateTime(value: string | null | undefined): string {
  return formatBusinessDateTime(value)
}
