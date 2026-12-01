import { describe, expect, it } from 'vitest'
import { moveById, moveByOffset } from './tripSteps.helpers'

const list = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]
const ids = (items: { id: number }[]) => items.map((item) => item.id)

describe('moveById', () => {
  it('moves an item down onto another item position', () => {
    expect(ids(moveById(list, 1, 3))).toEqual([2, 3, 1, 4])
  })

  it('moves an item up onto another item position', () => {
    expect(ids(moveById(list, 4, 2))).toEqual([1, 4, 2, 3])
  })

  it('returns the same array when nothing moves or an id is unknown', () => {
    expect(moveById(list, 2, 2)).toBe(list)
    expect(moveById(list, 9, 2)).toBe(list)
  })

  it('does not mutate the input', () => {
    moveById(list, 1, 4)
    expect(ids(list)).toEqual([1, 2, 3, 4])
  })
})

describe('moveByOffset', () => {
  it('moves one place up or down', () => {
    expect(ids(moveByOffset(list, 3, -1))).toEqual([1, 3, 2, 4])
    expect(ids(moveByOffset(list, 3, 1))).toEqual([1, 2, 4, 3])
  })

  it('stays put at either end', () => {
    expect(moveByOffset(list, 1, -1)).toBe(list)
    expect(moveByOffset(list, 4, 1)).toBe(list)
  })
})
