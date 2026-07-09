import { useQuery } from '@tanstack/react-query'
import { yardEntryService } from '../api/yardEntryService'
import { yardEntryKeys } from '@/lib/query-keys'

export function useYardEntry(id: number | undefined) {
  return useQuery({
    queryKey: yardEntryKeys.detail(id!),
    queryFn: () => yardEntryService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}
