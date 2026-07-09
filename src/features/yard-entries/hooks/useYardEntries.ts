import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { yardEntryService } from '../api/yardEntryService'
import { yardEntryKeys } from '@/lib/query-keys'
import type { YardEntryListParams } from '../types/yardEntry.type'

export function useYardEntries(params?: YardEntryListParams) {
  return useQuery({
    queryKey: yardEntryKeys.list(params as Record<string, unknown>),
    queryFn: () => yardEntryService.getAll(params as Record<string, unknown>),
    placeholderData: keepPreviousData,
  })
}
