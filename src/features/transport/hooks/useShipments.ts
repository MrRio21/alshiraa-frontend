import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { shipmentService } from '../api/shipmentService'
import { shipmentKeys } from '@/lib/query-keys'
import type { ShipmentListParams } from '../types/shipment.type'

export function invalidateShipmentLists(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
}

export function useShipments(params?: ShipmentListParams) {
  return useQuery({
    queryKey: shipmentKeys.list(params ?? {}),
    queryFn: () => shipmentService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useShipment(
  id: number | undefined,
  options?: { refetchOnMount?: 'always' | boolean }
) {
  return useQuery({
    queryKey: shipmentKeys.detail(id!),
    queryFn: () => shipmentService.getById(id!),
    enabled: id !== undefined && id > 0,
    refetchOnMount: options?.refetchOnMount,
  })
}
