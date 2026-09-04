import { useQueries } from '@tanstack/react-query'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { transportOrderKeys } from '@/lib/query-keys'
import type { PaginationParams } from '@/types/api.type'
import { transportOrderService } from '../../api/transportOrderService'
import { findActiveTransportOrder } from '../../utils/transportOrder.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'

interface WorkQueueOrderLookup {
  order: TransportOrder | null
  isLoading: boolean
}

export function useWorkQueueItemOrders(shipmentIds: number[], enabled: boolean) {
  const queries = useQueries({
    queries: shipmentIds.map((shipmentId) => ({
      queryKey: transportOrderKeys.list({
        shipment_id: shipmentId,
        per_page: 10,
      } as PaginationParams),
      queryFn: () =>
        transportOrderService.getAll({
          shipment_id: shipmentId,
          per_page: 10,
          sort_by: 'created_at',
          sort_dir: 'desc',
        }),
      enabled: enabled && shipmentId > 0,
      staleTime: 15_000,
      retry: false as const,
    })),
  })

  const byShipmentId = new Map<number, WorkQueueOrderLookup>()
  shipmentIds.forEach((shipmentId, index) => {
    const query = queries[index]
    byShipmentId.set(shipmentId, {
      order: findActiveTransportOrder(getPaginatedItems(query?.data)),
      isLoading: Boolean(query?.isPending),
    })
  })

  return {
    byShipmentId,
    isResolving: queries.some((query) => query.isPending),
  }
}
