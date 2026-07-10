import { useQuery } from '@tanstack/react-query'
import { yardServiceRateService } from '../api/yardServiceRateService'
import { yardServiceRateKeys } from '@/lib/query-keys'

export function useYardServiceRate(id: number | undefined) {
  return useQuery({
    queryKey: yardServiceRateKeys.detail(id!),
    queryFn: () => yardServiceRateService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}
