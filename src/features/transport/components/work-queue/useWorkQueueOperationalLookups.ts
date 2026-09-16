import { useQueries } from '@tanstack/react-query'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { transportOrderKeys } from '@/lib/query-keys'
import { transportOrderService } from '../../api/transportOrderService'
import { transportOrderContainerService } from '../../api/transportOrderContainerService'
import type { TransportOrderContainer } from '../../types/transportOrder.type'
import type { TransportContainerProgress } from '../../types/transportTripContainer.type'

interface WorkQueueProgressLookup {
  progress: TransportContainerProgress | null
  isLoading: boolean
}

interface WorkQueueContainersLookup {
  containers: TransportOrderContainer[]
  isLoading: boolean
}

export function useWorkQueueOrderProgress(orderIds: number[], enabled: boolean) {
  const uniqueIds = [...new Set(orderIds.filter((id) => id > 0))]
  const queries = useQueries({
    queries: uniqueIds.map((orderId) => ({
      queryKey: transportOrderKeys.containerProgress(orderId),
      queryFn: () => transportOrderService.getContainerProgress(orderId),
      enabled: enabled && orderId > 0,
      staleTime: 15_000,
      retry: false as const,
    })),
  })

  const byOrderId = new Map<number, WorkQueueProgressLookup>()
  uniqueIds.forEach((orderId, index) => {
    const query = queries[index]
    byOrderId.set(orderId, {
      progress: query?.data ?? null,
      isLoading: Boolean(query?.isPending),
    })
  })

  return { byOrderId }
}

export function useWorkQueueOrderContainers(orderIds: number[], enabled: boolean) {
  const uniqueIds = [...new Set(orderIds.filter((id) => id > 0))]
  const queries = useQueries({
    queries: uniqueIds.map((orderId) => ({
      queryKey: transportOrderKeys.containers(orderId),
      queryFn: async () => {
        const result = await transportOrderContainerService.getAll(orderId)
        return Array.isArray(result) ? result : getPaginatedItems(result)
      },
      enabled: enabled && orderId > 0,
      staleTime: 15_000,
      retry: false as const,
    })),
  })

  const byOrderId = new Map<number, WorkQueueContainersLookup>()
  uniqueIds.forEach((orderId, index) => {
    const query = queries[index]
    byOrderId.set(orderId, {
      containers: query?.data ?? [],
      isLoading: Boolean(query?.isPending),
    })
  })

  return { byOrderId }
}
