import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { yardExitService } from '../api/yardExitService'
import { yardExitKeys } from '@/lib/query-keys'

export function useYardExits(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: yardExitKeys.list(params),
    queryFn: () => yardExitService.getAll(params),
    placeholderData: keepPreviousData,
  })
}
