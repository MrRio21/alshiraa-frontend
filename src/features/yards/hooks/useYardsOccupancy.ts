import { useQueries } from '@tanstack/react-query'
import { yardSlotService } from '../api/yardSlotService'
import { yardSlotKeys } from '@/lib/query-keys'
import type { Yard } from '../types/yard.type'
import type { YardSlot, YardSlotStatus } from '../types/yardSlot.type'

export type SlotStatusCounts = Record<YardSlotStatus, number>

export interface YardOccupancy {
  yard: Yard
  slots: YardSlot[]
  counts: SlotStatusCounts
  emptyCount: number
  occupiedCount: number
  totalCount: number
  /** Slots that can hold cargo (everything except inactive). */
  usableCount: number
}

const emptyCounts = (): SlotStatusCounts => ({
  available: 0,
  occupied: 0,
  reserved: 0,
  maintenance: 0,
  inactive: 0,
})

/** Fetches every slot for every given yard in parallel, for occupancy bars, slot grids and KPI totals. */
export function useYardsOccupancy(yards: Yard[]) {
  const params = { per_page: 200 }

  const queries = useQueries({
    queries: yards.map((yard) => ({
      queryKey: yardSlotKeys.list(yard.id, params),
      queryFn: () => yardSlotService.getAll(yard.id, params),
      enabled: yard.id > 0,
    })),
  })

  const isLoading = queries.some((q) => q.isLoading)

  const occupancy: YardOccupancy[] = yards.map((yard, index) => {
    const slots = queries[index]?.data?.data ?? []
    const counts = emptyCounts()
    for (const slot of slots) counts[slot.status] = (counts[slot.status] ?? 0) + 1

    return {
      yard,
      slots,
      counts,
      emptyCount: counts.available,
      occupiedCount: counts.occupied,
      totalCount: slots.length,
      usableCount: slots.length - counts.inactive,
    }
  })

  const totals = occupancy.reduce(
    (acc, o) => ({
      empty: acc.empty + o.emptyCount,
      occupied: acc.occupied + o.occupiedCount,
      reserved: acc.reserved + o.counts.reserved,
      total: acc.total + o.totalCount,
      usable: acc.usable + o.usableCount,
    }),
    { empty: 0, occupied: 0, reserved: 0, total: 0, usable: 0 }
  )

  return { occupancy, totals, isLoading }
}
