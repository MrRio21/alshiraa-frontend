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

export interface FreePlace {
  slotId: number
  level: number
  label: string
  zone: YardMapZone | null
}

/**
 * One free place per slot with room: the next level up. `alsoTaken` counts places
 * already picked but not saved, per slot id, so a batch can fill one stack.
 */
export function freePlaces(map: YardMap, alsoTaken: Record<number, number> = {}): FreePlace[] {
  const of = (slots: YardMapSlot[], zone: YardMapZone | null) =>
    slots.flatMap((slot) => {
      if (slot.status !== 'available') return []
      const level = slot.levels.filter((l) => l.status === 'available')[alsoTaken[slot.id] ?? 0]
      return level ? [{ slotId: slot.id, level: level.level, label: level.label, zone }] : []
    })

  return [...map.zones.flatMap((zone) => of(zone.slots, zone)), ...of(map.unzoned.slots, null)]
}

/** Places (slot levels) by status, for the occupancy bar. */
export function countPlaces(sections: YardMapSection[]): SlotStatusCounts {
  const counts: SlotStatusCounts = { available: 0, occupied: 0, reserved: 0, maintenance: 0, inactive: 0 }
  for (const section of sections)
    for (const slot of section.slots) for (const level of slot.levels) counts[level.status] += 1
  return counts
}
