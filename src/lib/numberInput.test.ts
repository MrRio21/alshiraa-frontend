import { describe, expect, it } from 'vitest'
import { normalizeNumberText } from './numberInput'

describe('normalizeNumberText', () => {
  it('turns Arabic-Indic and Persian digits into Western digits', () => {
    expect(normalizeNumberText('١٥')).toBe('15')
    expect(normalizeNumberText('۱۲۳')).toBe('123')
  })

  it('accepts the Arabic decimal mark and commas as the decimal point', () => {
    expect(normalizeNumberText('٥٫٥')).toBe('5.5')
    expect(normalizeNumberText('2,75')).toBe('2.75')
    expect(normalizeNumberText('١٢،٥')).toBe('12.5')
  })

  it('keeps one dot and drops letters and symbols', () => {
    expect(normalizeNumberText('1.2.3')).toBe('1.23')
    expect(normalizeNumberText('15%abc')).toBe('15')
  })

  it('drops the sign and the decimals unless allowed', () => {
    expect(normalizeNumberText('-5')).toBe('5')
    expect(normalizeNumberText('-5', { allowNegative: true })).toBe('-5')
    expect(normalizeNumberText('5.5', { allowDecimal: false })).toBe('55')
  })
})
