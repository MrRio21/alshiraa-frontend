import { useQuery } from '@tanstack/react-query'
import { yardService } from '../api/yardService'
import { yardKeys } from '@/lib/query-keys'

export function useYard(id: number | undefined) {
  return useQuery({
    queryKey: yardKeys.detail(id!),
    queryFn: () => yardService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}
