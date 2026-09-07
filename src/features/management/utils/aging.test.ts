import { describe, expect, it } from 'vitest'
import { formatAgeMinutes } from './aging'

describe('formatAgeMinutes', () => {
  it('formats minutes, hours, and days in Arabic', () => {
    expect(formatAgeMinutes(0)).toBe('أقل من دقيقة')
    expect(formatAgeMinutes(1)).toBe('دقيقة واحدة')
    expect(formatAgeMinutes(2)).toBe('دقيقتان')
    expect(formatAgeMinutes(12)).toBe('12 دقيقة')
    expect(formatAgeMinutes(60)).toBe('ساعة واحدة')
    expect(formatAgeMinutes(90)).toBe('ساعة واحدة و30 دقيقة')
    expect(formatAgeMinutes(480)).toBe('8 ساعات')
    expect(formatAgeMinutes(1440)).toBe('يوم واحد')
    expect(formatAgeMinutes(2880)).toBe('يومان')
    expect(formatAgeMinutes(3120)).toBe('يومان و4 ساعات')
  })

  it('does not expose raw minute counts', () => {
    expect(formatAgeMinutes(2880)).not.toContain('2880')
    expect(formatAgeMinutes(2880)).not.toContain('min')
  })

  it('handles empty values', () => {
    expect(formatAgeMinutes(null)).toBe('—')
    expect(formatAgeMinutes(undefined)).toBe('—')
  })
})
