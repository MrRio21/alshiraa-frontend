import { useQuery } from '@tanstack/react-query'
import { shipmentKeys } from '@/lib/query-keys'
import { followUpService } from '../api/followUpService'

export function useFollowUp(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.followUp(shipmentId!),
    queryFn: () => followUpService.get(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
    retry: false,
  })
}

export function useFollowUpDeliveryOrder(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.followUpDeliveryOrder(shipmentId!),
    queryFn: () => followUpService.getDeliveryOrder(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
    retry: false,
    refetchOnMount: 'always',
  })
}
