import { describe, expect, it } from 'vitest'
import type { YardMap, YardMapSlot } from '../types/yardMap.type'
import { freePlaces, placesToMove } from './yardMap'

/** A slot three high, holding `stacked` entries. */
function slot(id: number, stacked: number, status: YardMapSlot['status'] = stacked === 3 ? 'occupied' : 'available'): YardMapSlot {
  return {
    id, slot_code: `A${id}`, position: id, max_levels: 3, status,
    levels: [1, 2, 3].map((level) => ({
      level, label: `A${id}-${level}`, entry: null, status: level <= stacked ? 'occupied' : status === 'occupied' ? 'available' : status,
    })),
  }
}

const summary = { total: 0, occupied: 0, available: 0 }
const mapOf = (...slots: YardMapSlot[]): YardMap => ({
  yard_id: 1, summary, unzoned: { summary, slots: [] },
  zones: [{ id: 1, code: 'A', name_ar: 'أ', name_en: null, slots_count: slots.length, max_levels: 3, summary, slots }],
})
const labels = (places: { label: string }[]) => places.map((place) => place.label)

describe('free places of a zone', () => {
  it('opens a level only when the one below is full in every slot', () => {
    expect(labels(freePlaces(mapOf(slot(1, 1), slot(2, 0))))).toEqual(['A2-1'])
    expect(labels(freePlaces(mapOf(slot(1, 1), slot(2, 1))))).toEqual(['A1-2', 'A2-2'])
    expect(labels(freePlaces(mapOf(slot(1, 2), slot(2, 1))))).toEqual(['A2-2'])
  })

  it('does not wait for a slot that takes nothing', () => {
    expect(labels(freePlaces(mapOf(slot(1, 1), slot(2, 0, 'maintenance'))))).toEqual(['A1-2'])
  })

  it('counts the places a batch has picked', () => {
    const map = mapOf(slot(1, 1), slot(2, 0))
    expect(labels(freePlaces(map, { 2: 1 }))).toEqual(['A1-2', 'A2-2'])
    // Listed before the row that fills A2-1: both are saved together.
    expect(labels(freePlaces(map, {}, { 1: 1, 2: 1 }))).toEqual(['A1-2', 'A2-1'])
  })

  it('lets the top of a stack move onto others, so what is under it can leave', () => {
    expect(labels(placesToMove(mapOf(slot(1, 2), slot(2, 2)), 1))).toEqual(['A2-3'])
  })
})
