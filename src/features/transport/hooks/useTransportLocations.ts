import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { transportLocationKeys } from '@/lib/query-keys'
import type { PaginationParams } from '@/types/api.type'
import { transportLocationService } from '../api/transportLocationService'
import type { TransportLocationListParams } from '../types/transportLocation.type'

export function useTransportLocations(params?: TransportLocationListParams, enabled = true) {
  return useQuery({
    queryKey: transportLocationKeys.list(params as PaginationParams | undefined),
    queryFn: () => transportLocationService.getAll(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useTransportLocation(id: number | undefined) {
  return useQuery({
    queryKey: transportLocationKeys.detail(id!),
    queryFn: () => transportLocationService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}
