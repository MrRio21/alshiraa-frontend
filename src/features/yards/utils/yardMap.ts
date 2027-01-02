import type { SlotStatusCounts } from '../hooks/useYardsOccupancy'
import type { YardMap, YardMapLevel, YardMapSection, YardMapSlot, YardMapZone } from '../types/yardMap.type'

export interface MapPlace {
  slot: YardMapSlot
  level: YardMapLevel
}

export function allSlots(map: YardMap): YardMapSlot[] {
  return [...map.zones.flatMap((zone) => zone.slots), ...map.unzoned.slots]
}

/** What must leave before this level can (top first). */
export function levelsAbove(slot: YardMapSlot, level: number): YardMapLevel[] {
  return slot.levels.filter((l) => l.level > level && l.status === 'occupied').reverse()
}

/** Finds a place again after a refetch; null when the slot is gone. */
export function findPlace(map: YardMap, slotId: number, level: number): MapPlace | null {
  const slot = allSlots(map).find((s) => s.id === slotId)
  const found = slot?.levels.find((l) => l.level === level)
  return slot && found ? { slot, level: found } : null
}

/** The places called exactly this: every level of A2, or A2-1 alone. A1 is not A10. */
export function placesNamed(map: YardMap, name: string): MapPlace[] {
  const wanted = name.trim().toUpperCase()
  return allSlots(map).flatMap((slot) =>
    slot.levels
      .filter((level) => slot.slot_code.toUpperCase() === wanted || level.label.toUpperCase() === wanted)
      .map((level) => ({ slot, level }))
  )
}

export function placesOfEntries(map: YardMap, entryIds: number[]): MapPlace[] {
  const wanted = new Set(entryIds)
  return allSlots(map).flatMap((slot) =>
    slot.levels.filter((level) => level.entry && wanted.has(level.entry.id)).map((level) => ({ slot, level }))
  )
}

export interface FreePlace {
  slotId: number
  level: number
  label: string
  zone: YardMapZone | null
}

/**
 * One free place per slot with room: the next level up. `alsoTaken` counts places
 * already picked but not saved, per slot id, so a batch can fill one stack.
 *
 * A zone fills level by level, as the backend requires: level 2 is offered only
 * once level 1 is taken in all its usable slots. `filled` is what counts for
 * that, when it is more than `alsoTaken` (the later rows of a batch).
 */
export function freePlaces(map: YardMap, alsoTaken: Record<number, number> = {}, filled = alsoTaken): FreePlace[] {
  const next = (slot: YardMapSlot, taken: Record<number, number>) =>
    slot.status === 'available' ? slot.levels.filter((l) => l.status === 'available')[taken[slot.id] ?? 0] : undefined

  const of = (slots: YardMapSlot[], zone: YardMapZone | null) => {
    const open = zone ? Math.min(...slots.map((slot) => next(slot, filled)?.level ?? Infinity)) : Infinity
    return slots.flatMap((slot) => {
      const level = next(slot, alsoTaken)
      return level && level.level <= open ? [{ slotId: slot.id, level: level.level, label: level.label, zone }] : []
    })
  }

  return [...map.zones.flatMap((zone) => of(zone.slots, zone)), ...of(map.unzoned.slots, null)]
}

/** Where an entry of this slot can move. The gap it leaves behind does not hold it back. */
export function placesToMove(map: YardMap, fromSlotId: number): FreePlace[] {
  const others = <T extends YardMapSection>(section: T): T => ({ ...section, slots: section.slots.filter((slot) => slot.id !== fromSlotId) })
  return freePlaces({ ...map, zones: map.zones.map(others), unzoned: others(map.unzoned) })
}

/** Places (slot levels) by status, for the occupancy bar. */
export function countPlaces(sections: YardMapSection[]): SlotStatusCounts {
  const counts: SlotStatusCounts = { available: 0, occupied: 0, reserved: 0, maintenance: 0, inactive: 0 }
  for (const section of sections)
    for (const slot of section.slots) for (const level of slot.levels) counts[level.status] += 1
  return counts
}
