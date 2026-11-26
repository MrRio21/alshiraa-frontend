import { describe, expect, it } from 'vitest'
import { daysUntilReturn, returnRemainingLabel, returnUrgency } from './containerReturnUrgency'

const today = new Date(2026, 11, 1, 15, 30) // 2026-12-01, afternoon

describe('container return urgency', () => {
  it('counts calendar days from today, ignoring the time of day', () => {
    expect(daysUntilReturn('2026-12-01', today)).toBe(0)
    expect(daysUntilReturn('2026-12-04', today)).toBe(3)
    expect(daysUntilReturn('2026-11-29', today)).toBe(-2)
  })

  it('is amber within 3 days (today included) and red once passed', () => {
    expect(returnUrgency(4)).toBe('normal')
    expect(returnUrgency(3)).toBe('due_soon')
    expect(returnUrgency(0)).toBe('due_soon')
    expect(returnUrgency(-1)).toBe('overdue')
    expect(returnUrgency(null)).toBe('normal')
  })

  it('labels the remaining or late days', () => {
    expect(returnRemainingLabel(0)).toBe('اليوم آخر يوم')
    expect(returnRemainingLabel(2)).toBe('متبقي يومان')
    expect(returnRemainingLabel(3)).toBe('متبقي 3 أيام')
    expect(returnRemainingLabel(-1)).toBe('متأخر يوم')
    expect(returnRemainingLabel(-5)).toBe('متأخر 5 أيام')
  })
})
