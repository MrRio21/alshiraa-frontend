import type { YardMap } from '@/features/yards/types/yardMap.type'
import { freePlaces } from '@/features/yards/utils/yardMap'

/**
 * Free slots of a zone for `count` entries, a slot id per entry in order (null
 * when the zone is full). Lowest levels first, so as little as possible is
 * stacked on something else. `taken` counts places already picked, per slot.
 */
export function autoPlaces(map: YardMap, zoneId: number, count: number, taken: Record<number, number> = {}): (number | null)[] {
  const used = { ...taken }
  return Array.from({ length: count }, () => {
    const free = freePlaces(map, used).filter((place) => place.zone?.id === zoneId)
    if (free.length === 0) return null
    const next = free.reduce((lowest, place) => (place.level < lowest.level ? place : lowest))
    used[next.slotId] = (used[next.slotId] ?? 0) + 1
    return next.slotId
  })
}
