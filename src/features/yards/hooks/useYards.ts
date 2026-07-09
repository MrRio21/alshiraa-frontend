import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { yardService } from '../api/yardService'
import { yardKeys } from '@/lib/query-keys'
import type { PaginationParams } from '@/types/api.type'

export function useYards(params?: PaginationParams) {
  return useQuery({
    queryKey: yardKeys.list(params),
    queryFn: () => yardService.getAll(params),
    placeholderData: keepPreviousData,
  })
}
