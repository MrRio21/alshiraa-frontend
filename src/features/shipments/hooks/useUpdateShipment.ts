import { useMutation } from '@tanstack/react-query'
import { updateShipment } from '../api/updateShipment'
import type { ShipmentPayload } from '../api/createShipment'
import { queryClient } from '@/lib/queryClient'
import { shipmentKeys } from '@/lib/query-keys'

export function useUpdateShipment() {
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ShipmentPayload }) =>
      updateShipment(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(variables.id) })
    },
  })
}
