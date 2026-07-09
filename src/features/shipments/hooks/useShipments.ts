import { useQuery } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { getShipments, getShipment } from '../api/getShipments'
import { shipmentKeys } from '@/lib/query-keys'
import type { ShipmentFilterParams } from '../types/shipment.type'

export function useShipments(params?: ShipmentFilterParams) {
  return useQuery({
    queryKey: shipmentKeys.list(params ?? {}),
    queryFn: () => getShipments(params),
    placeholderData: keepPreviousData,
  })
}

export function useShipment(id: number | undefined) {
  return useQuery({
    queryKey: shipmentKeys.detail(id!),
    queryFn: () => getShipment(id!),
    enabled: id !== undefined,
  })
}
