import { useMutation } from '@tanstack/react-query'
import { createShipment, type ShipmentPayload } from '../api/createShipment'
import { queryClient } from '@/lib/queryClient'
import { shipmentKeys } from '@/lib/query-keys'
import type { Shipment } from '../types/shipment.type'

export function useCreateShipment() {
  return useMutation({
    mutationFn: (data: ShipmentPayload) => createShipment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
      queryClient.invalidateQueries({ queryKey: [...shipmentKeys.lists(), 'latest-number'] })
    },
  })
}

export type { ShipmentPayload, Shipment }
