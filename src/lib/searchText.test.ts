import { describe, expect, it } from 'vitest'
import { filterOptions, normalizeSearchText } from './searchText'

describe('normalizeSearchText', () => {
  it('folds Arabic spelling variants, diacritics and Latin case', () => {
    expect(normalizeSearchText('مؤسسة الأمل')).toBe(normalizeSearchText('موسسه الامل'))
    expect(normalizeSearchText('إبراهيم آل مُصطفى')).toBe('ابراهيم ال مصطفي')
    expect(normalizeSearchText('  ACME   Trading ')).toBe('acme trading')
  })
})

describe('filterOptions', () => {
  const items = [
    { id: 1, name: 'شركة ديسباتش جلوبال لوجيستسك', code: '253' },
    { id: 2, name: 'مؤسسة الأمل للتجارة' },
    { id: 3, name: 'Acme Trading Co', code: 'C-77' },
  ]

  it('returns everything for an empty query', () => {
    expect(filterOptions(items, '   ')).toHaveLength(3)
  })

  it('matches by name regardless of spelling variants', () => {
    expect(filterOptions(items, 'موسسه امل').map((i) => i.id)).toEqual([2])
  })

  it('matches by code', () => {
    expect(filterOptions(items, '253').map((i) => i.id)).toEqual([1])
    expect(filterOptions(items, 'c-77').map((i) => i.id)).toEqual([3])
  })

  it('requires every word to match, in any order', () => {
    expect(filterOptions(items, 'جلوبال ديسباتش').map((i) => i.id)).toEqual([1])
    expect(filterOptions(items, 'جلوبال acme')).toEqual([])
  })
})
