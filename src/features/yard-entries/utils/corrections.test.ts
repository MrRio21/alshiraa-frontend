import { expect, it } from 'vitest'
import { isAnotherDay } from './corrections'

it('compares days as they are in Saudi Arabia, where storage is counted', () => {
  // 11 at night and 1 in the morning there: the same UTC day, two storage days.
  expect(isAnotherDay('2026-12-20T20:00:00Z', '2026-12-20T22:00:00Z')).toBe(true)
  // 2:30 and 3:30 in the morning there.
  expect(isAnotherDay('2026-12-19T23:30:00Z', '2026-12-20T00:30:00Z')).toBe(false)
  expect(isAnotherDay('', '2026-12-20T00:30:00Z')).toBe(false)
})
