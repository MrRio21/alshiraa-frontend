import { afterEach, describe, expect, it, vi } from 'vitest'
import { setLocale } from '@/i18n/locale'
import {
  BUSINESS_TIME_ZONE,
  businessDatetimeLocalToIso,
  toBusinessDatetimeLocal,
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
} from '@/features/transport/utils/shipmentTableConstants'
import { formatNotificationRelativeTime } from '@/features/notifications/utils/notificationPresentation'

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
    expect(formatBusinessDateTime(SAUDI_17)).toBe('22 سبتمبر 17:00')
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
    expect(formatBusinessDateTime(MIDNIGHT_BOUNDARY)).not.toContain('22 سبتمبر')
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

  it('formats shipment timestamps in Saudi time', () => {
    expect(formatShipmentDate(SAUDI_17)).toBe('22 سبتمبر')
    expect(formatShipmentTime(SAUDI_17)).toBe('17:00')
  })

  it('keeps container return dates as YYYY-MM-DD', () => {
    expect(calendarDateFromValue('2026-10-10')).toBe('2026-10-10')
    expect(calendarDateFromValue('2026-10-10T00:00:00Z')).toBe('2026-10-10')
    expect(calendarDateFromValue('2026-10-10T00:00:00.000000Z')).toBe('2026-10-10')
  })

  it('shows absolute notification dates in Asia/Riyadh', () => {
    const now = Date.parse('2026-10-10T00:00:00Z')
    expect(formatNotificationRelativeTime(MIDNIGHT_BOUNDARY, now)).toBe('23 سبتمبر')
    expect(formatNotificationRelativeTime('2026-10-10T08:00:00Z', Date.parse('2026-10-10T08:05:00Z'))).toMatch(
      /^منذ [5٥] دقيقة$/
    )
  })
})

describe('datetime-local in Riyadh time', () => {
  it('shows an instant as Riyadh wall time and sends it back with +03:00', () => {
    expect(toBusinessDatetimeLocal('2026-11-30T21:30:00Z')).toBe('2026-12-01T00:30')
    expect(toBusinessDatetimeLocal(null)).toBe('')
    expect(businessDatetimeLocalToIso('2026-12-01T00:30')).toBe('2026-12-01T00:30:00+03:00')
    expect(businessDatetimeLocalToIso('')).toBeNull()
  })
})
