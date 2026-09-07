import { describe, expect, it } from 'vitest'
import { isSearchableQuery } from './searchQuery'

describe('isSearchableQuery', () => {
  it('rejects empty and one-letter input', () => {
    expect(isSearchableQuery('')).toBe(false)
    expect(isSearchableQuery(' ')).toBe(false)
    expect(isSearchableQuery('أ')).toBe(false)
  })

  it('accepts two-character text and numeric ids', () => {
    expect(isSearchableQuery('HL')).toBe(true)
    expect(isSearchableQuery('12')).toBe(true)
    expect(isSearchableQuery('7')).toBe(true)
  })
})
