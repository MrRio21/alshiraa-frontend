import { useQueries } from '@tanstack/react-query'
import { yardSlotService } from '../api/yardSlotService'
import { yardSlotKeys } from '@/lib/query-keys'
import type { Yard } from '../types/yard.type'
import type { YardSlot } from '../types/yardSlot.type'

export interface YardOccupancy {
  yard: Yard
  slots: YardSlot[]
  emptyCount: number
  occupiedCount: number
  totalCount: number
}

/** Fetches every slot for every given yard in parallel, for the yard map + KPI aggregation. */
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
    return {
      yard,
      slots,
      emptyCount: slots.filter((s) => s.status === 'available').length,
      occupiedCount: slots.filter((s) => s.status === 'occupied').length,
      totalCount: slots.length,
    }
  })

  const totals = occupancy.reduce(
    (acc, o) => ({
      empty: acc.empty + o.emptyCount,
      occupied: acc.occupied + o.occupiedCount,
      total: acc.total + o.totalCount,
    }),
    { empty: 0, occupied: 0, total: 0 }
  )

  return { occupancy, totals, isLoading }
}
