import { describe, expect, it } from 'vitest'
import { normalizeResourceOptions } from './resourceOptions'

describe('normalizeResourceOptions', () => {
  it('reads a flat options array', () => {
    expect(
      normalizeResourceOptions([
        { id: 3, name: 'عميل أ' },
        { id: '4', name: 'عميل ب' },
      ])
    ).toEqual([
      { id: 3, name: 'عميل أ' },
      { id: 4, name: 'عميل ب' },
    ])
  })

  it('reads a wrapped items payload', () => {
    expect(normalizeResourceOptions({ items: [{ id: 1, name: 'Port' }] })).toEqual([
      { id: 1, name: 'Port' },
    ])
  })

  it('drops invalid rows', () => {
    expect(normalizeResourceOptions([{ id: 0, name: 'x' }, { name: 'y' }, null])).toEqual([])
  })
})
