import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { yardKeys } from '@/lib/query-keys'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { fetchYardOptions, yardService } from '../api/yardService'
import type { YardOption } from '../types/yard.type'

export const useYardChoice = create<{ yardId: number | null; choose: (yardId: number) => void }>()(
  persist((set) => ({ yardId: null, choose: (yardId) => set({ yardId }) }), { name: 'current_yard' }),
)

const NO_YARDS: YardOption[] = []

/**
 * The yard every yard screen works on. With one active yard that is always it;
 * with more, it is the one last chosen on this device (the first registered until then).
 */
export function useCurrentYard() {
  const { data: yards = NO_YARDS, isLoading, error, refetch } = useQuery({
    queryKey: [...yardKeys.lists(), 'options'],
    queryFn: fetchYardOptions,
  })
  const chosenId = useYardChoice((state) => state.yardId)
  const choose = useYardChoice((state) => state.choose)
  const first = yards.reduce<YardOption | null>((min, yard) => (min && min.id < yard.id ? min : yard), null)

  return {
    yards,
    yard: yards.find((yard) => yard.id === chosenId) ?? first,
    /** There is something to choose between, so show the choice. */
    hasChoice: yards.length > 1,
    choose,
    isLoading,
    error,
    refetch,
  }
}

/** The current yard as a list filter; "all yards" is offered only when there are several. */
export function useYardFilter() {
  const { yard, hasChoice, choose, isLoading } = useCurrentYard()
  const [all, setAll] = useState(false)
  const spansYards = hasChoice && all

  return {
    yardId: spansYards ? null : (yard?.id ?? null),
    hasChoice,
    /** Rows may come from different yards, so say which. */
    spansYards,
    isLoading,
    onChange: (yardId: number | null) => {
      setAll(yardId === null)
      if (yardId !== null) choose(yardId)
    },
  }
}

/** True when the list of yards would hold nothing but the current one. Inactive yards count: the list is the way to them. */
export function useIsOnlyYard(enabled: boolean) {
  const params = { per_page: 2, status: 'all' }
  const { data } = useQuery({
    queryKey: yardKeys.list(params),
    queryFn: () => yardService.getAll(params),
    enabled,
  })
  return data !== undefined && getTotalCount(data) === 1 && getPaginatedItems(data)[0]?.is_active === true
}
