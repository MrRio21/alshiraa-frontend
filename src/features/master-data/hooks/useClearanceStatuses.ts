import { useQuery } from '@tanstack/react-query'
import { clearanceStatusService } from '../api'
import { clearanceStatusKeys } from '@/lib/query-keys'
import type { PaginationParams } from '@/types/api.type'

export function useClearanceStatuses(params?: PaginationParams) {
  return useQuery({
    queryKey: clearanceStatusKeys.list(params),
    queryFn: () => clearanceStatusService.getAll(params),
  })
}
