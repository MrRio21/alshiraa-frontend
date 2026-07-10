import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { yardServiceRateService } from '../api/yardServiceRateService'
import { yardServiceRateKeys } from '@/lib/query-keys'
import type { PaginationParams } from '@/types/api.type'

export function useYardServiceRates(params?: PaginationParams) {
  return useQuery({
    queryKey: yardServiceRateKeys.list(params),
    queryFn: () => yardServiceRateService.getAll(params),
    placeholderData: keepPreviousData,
  })
}
