import { useQuery } from '@tanstack/react-query'
import { vesselStatusService } from '../api'
import { vesselStatusKeys } from '@/lib/query-keys'
import type { PaginationParams } from '@/types/api.type'

export function useVesselStatuses(params?: PaginationParams) {
  return useQuery({
    queryKey: vesselStatusKeys.list(params),
    queryFn: () => vesselStatusService.getAll(params),
  })
}
