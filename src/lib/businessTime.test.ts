import { afterEach, describe, expect, it, vi } from 'vitest'
import { setLocale } from '@/i18n/locale'
import {
  BUSINESS_TIME_ZONE,
  calendarDateFromValue,
  formatBusinessDate,
  formatBusinessDateTime,
  formatBusinessTime,
  formatCalendarDate,
  resolveReturnDueDate,
  todayDateOnly,
} from './businessTime'
import {
  formatShipmentDate,
  formatShipmentDateTime,
  formatShipmentTime,
} from '@/features/shipments/utils/shipmentTableConstants'
import { formatDateTime } from '@/features/container-extensions/utils/dates'
import { formatActivityScalar } from '@/features/shipments/utils/activityValue'
import { formatNotificationRelativeTime } from '@/features/notifications/utils/notificationPresentation'
import { deadlineUrgency, deadlineUrgencyLabel } from '@/features/container-extensions/utils/presentation'
import { toDateInputValue } from '@/features/shipments/utils/followUpWorkspace'

const SAUDI_17 = '2026-09-22T14:00:00.000000Z'
const MIDNIGHT_BOUNDARY = '2026-09-22T22:30:00Z'

describe('business timezone display', () => {
  afterEach(() => {
    setLocale('ar')
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('uses the centralized Asia/Riyadh zone', () => {
    expect(BUSINESS_TIME_ZONE).toBe('Asia/Riyadh')
  })

  it('displays 2026-09-22T14:00:00.000000Z as Saudi 17:00', () => {
    expect(formatBusinessTime(SAUDI_17)).toBe('17:00')
    expect(formatShipmentTime(SAUDI_17)).toBe('17:00')
    expect(formatDateTime(SAUDI_17)).toBe('22 سبتمبر 17:00')
    expect(formatShipmentDateTime(SAUDI_17)).toBe('22 سبتمبر 17:00')
  })

  it('keeps Saudi 17:00 even if Date local getters lie about UTC', () => {
    vi.spyOn(Date.prototype, 'getHours').mockReturnValue(14)
    vi.spyOn(Date.prototype, 'getUTCHours').mockReturnValue(14)
    vi.spyOn(Date.prototype, 'getDate').mockReturnValue(22)
    vi.spyOn(Date.prototype, 'getFullYear').mockReturnValue(2026)
    expect(formatBusinessTime(SAUDI_17)).toBe('17:00')
    expect(formatShipmentDateTime(SAUDI_17)).toBe('22 سبتمبر 17:00')
  })

  it('keeps Saudi 17:00 even if Date local getters lie about a non-Saudi zone', () => {
    vi.spyOn(Date.prototype, 'getHours').mockReturnValue(10)
    vi.spyOn(Date.prototype, 'getDate').mockReturnValue(22)
    vi.spyOn(Date.prototype, 'toLocaleTimeString').mockReturnValue('10:00')
    vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue('9/22/2026')
    expect(formatBusinessTime(SAUDI_17)).toBe('17:00')
    expect(formatBusinessDate(SAUDI_17)).toBe('22 سبتمبر')
  })

  it('crosses the Saudi midnight boundary from the same instant', () => {
    expect(formatBusinessDate(MIDNIGHT_BOUNDARY)).toBe('23 سبتمبر')
    expect(formatBusinessTime(MIDNIGHT_BOUNDARY)).toBe('01:30')
    expect(formatBusinessDateTime(MIDNIGHT_BOUNDARY)).toBe('23 سبتمبر 01:30')
    expect(formatShipmentDate(MIDNIGHT_BOUNDARY)).toBe('23 سبتمبر')
    expect(formatShipmentTime(MIDNIGHT_BOUNDARY)).toBe('01:30')
    expect(formatDateTime(MIDNIGHT_BOUNDARY)).not.toContain('22 سبتمبر')
  })

  it('never mixes a UTC date with a Saudi or browser-local time', () => {
    const formatted = formatBusinessDateTime(MIDNIGHT_BOUNDARY)
    expect(formatted).toBe(`${formatBusinessDate(MIDNIGHT_BOUNDARY)} ${formatBusinessTime(MIDNIGHT_BOUNDARY)}`)
    expect(formatted).not.toBe('22 سبتمبر 01:30')
    expect(formatted.slice(0, 10)).not.toBe(MIDNIGHT_BOUNDARY.slice(0, 10))
  })

  it('formats Arabic locale month names', () => {
    setLocale('ar')
    expect(formatBusinessDateTime(SAUDI_17, 'ar-SA')).toBe('22 سبتمبر 17:00')
    expect(formatCalendarDate('2026-10-10', 'ar-SA')).toBe('10 أكتوبر')
  })

  it('formats English locale month names', () => {
    setLocale('en')
    expect(formatBusinessDateTime(SAUDI_17, 'en-US')).toBe('22 September 17:00')
    expect(formatBusinessDateTime(MIDNIGHT_BOUNDARY, 'en-US')).toBe('23 September 01:30')
    expect(formatCalendarDate('2026-10-10', 'en-US')).toBe('10 October')
    expect(formatShipmentDateTime(SAUDI_17)).toBe('22 September 17:00')
  })

  it('renders DATE-only 2026-10-10 as 10 October without shifting the day', () => {
    vi.spyOn(Date.prototype, 'getDate').mockReturnValue(9)
    vi.spyOn(Date.prototype, 'getUTCDate').mockReturnValue(10)
    expect(formatCalendarDate('2026-10-10', 'en-US')).toBe('10 October')
    expect(formatCalendarDate('2026-10-10', 'ar-SA')).toBe('10 أكتوبر')
    expect(formatBusinessDate('2026-10-10', 'en-US')).toBe('10 October')
    expect(formatBusinessDateTime('2026-10-10', 'en-US')).toBe('10 October')
    expect(formatBusinessTime('2026-10-10')).toBe('—')
  })

  it('keeps return_due_date as the intended calendar date', () => {
    expect(resolveReturnDueDate({ return_due_date: '2026-10-10' })).toBe('2026-10-10')
    expect(formatCalendarDate('2026-10-10')).toBe('10 أكتوبر')
  })

  it('does not shift legacy return_due_at UTC midnight to the next Saudi day', () => {
    expect(calendarDateFromValue('2026-10-10T00:00:00Z')).toBe('2026-10-10')
    expect(calendarDateFromValue('2026-10-10T00:00:00.000000Z')).toBe('2026-10-10')
    expect(
      resolveReturnDueDate({
        return_due_date: null,
        return_due_at: '2026-10-10T00:00:00Z',
      })
    ).toBe('2026-10-10')
    expect(formatCalendarDate('2026-10-10T00:00:00Z', 'en-US')).toBe('10 October')
    expect(formatCalendarDate(resolveReturnDueDate({ return_due_at: '2026-10-10T00:00:00Z' }), 'en-US')).not.toBe(
      '11 October'
    )
  })

  it('prefers return_due_date over return_due_at', () => {
    expect(
      resolveReturnDueDate({
        return_due_date: '2026-10-10',
        return_due_at: '2026-10-11T00:00:00Z',
      })
    ).toBe('2026-10-10')
  })

  it('computes todayDateOnly in Asia/Riyadh, including the midnight boundary', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-10T22:00:00Z'))
    expect(todayDateOnly()).toBe('2026-10-11')

    vi.setSystemTime(new Date('2026-10-10T20:59:00Z'))
    expect(todayDateOnly()).toBe('2026-10-10')

    vi.setSystemTime(new Date('2026-10-10T21:00:00Z'))
    expect(todayDateOnly()).toBe('2026-10-11')
  })

  it('agrees deadline urgency with the Saudi business calendar', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-10T22:00:00Z'))
    expect(todayDateOnly()).toBe('2026-10-11')
    expect(deadlineUrgency('2026-10-10')).toBe('overdue')
    expect(deadlineUrgencyLabel('2026-10-10')).toBe('متأخر')
    expect(deadlineUrgency('2026-10-11')).toBe('final_day')
    expect(deadlineUrgencyLabel('2026-10-11')).toBe('آخر يوم')
    expect(deadlineUrgency('2026-10-12')).toBe('due_soon')
    expect(deadlineUrgencyLabel('2026-10-12')).toBe('متبقي 1 أيام')
    expect(deadlineUrgency('2026-10-13')).toBe('due_soon')
    expect(deadlineUrgencyLabel('2026-10-13')).toBe('متبقي 2 أيام')
    expect(deadlineUrgency('2026-10-14')).toBe('due_soon')
  })

  it('formats shipment activity timestamps in Saudi time', () => {
    expect(formatShipmentDate(SAUDI_17)).toBe('22 سبتمبر')
    expect(formatShipmentTime(SAUDI_17)).toBe('17:00')
    expect(formatActivityScalar(SAUDI_17)).toBe('22 سبتمبر 17:00')
    expect(formatActivityScalar(MIDNIGHT_BOUNDARY)).toBe('23 سبتمبر 01:30')
    expect(formatActivityScalar('2026-10-10', 'container_return_date')).toBe('10 أكتوبر')
  })

  it('keeps representative container return dates as YYYY-MM-DD', () => {
    expect(toDateInputValue('2026-10-10')).toBe('2026-10-10')
    expect(toDateInputValue('2026-10-10T00:00:00Z')).toBe('2026-10-10')
    expect(toDateInputValue('2026-10-10T00:00:00.000000Z')).toBe('2026-10-10')
  })

  it('shows absolute notification dates in Asia/Riyadh', () => {
    const now = Date.parse('2026-10-10T00:00:00Z')
    expect(formatNotificationRelativeTime(MIDNIGHT_BOUNDARY, now)).toBe('23 سبتمبر')
    expect(formatNotificationRelativeTime('2026-10-10T08:00:00Z', Date.parse('2026-10-10T08:05:00Z'))).toMatch(
      /^منذ [5٥] دقيقة$/
    )
  })
})
