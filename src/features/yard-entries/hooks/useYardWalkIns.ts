import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { yardEntryKeys } from '@/lib/query-keys'
import { yardWalkInService } from '../api/yardWalkInService'
import type { YardWalkInListParams } from '../types/yardWalkIn.type'

// Under the entries' lists key: they are read from the entries, so a saved entry refreshes them.
const keys = [...yardEntryKeys.lists(), 'walk-ins'] as const

export function useYardWalkIns(params: YardWalkInListParams, enabled = true) {
  return useQuery({
    queryKey: [...keys, params],
    queryFn: () => yardWalkInService.list(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}

/** Whose ID number it is, once enough of it is typed. */
export function useWalkInLookup(typed: string) {
  const idNumber = useDebouncedValue(typed.trim(), 400)
  return useQuery({
    queryKey: [...keys, 'lookup', idNumber],
    queryFn: () => yardWalkInService.lookup(idNumber),
    enabled: idNumber.length >= 5,
  })
}
