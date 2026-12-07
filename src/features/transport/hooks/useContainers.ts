import { useQuery } from '@tanstack/react-query'
import { shipmentContainerService } from '../api/shipmentContainerService'
import { shipmentKeys } from '@/lib/query-keys'

export function useContainers(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.containers(shipmentId!),
    queryFn: () => shipmentContainerService.list(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
    refetchOnMount: 'always',
  })
}
