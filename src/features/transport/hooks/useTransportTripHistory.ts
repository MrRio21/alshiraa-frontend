import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { transportOrderKeys } from '@/lib/query-keys'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { transportOrderService } from '../api/transportOrderService'
import { transportOrderContainerService } from '../api/transportOrderContainerService'
import type { TransportOrderContainer } from '../types/transportOrder.type'
import { mergeContainerProgress, uniqueOrderContainers } from '../utils/transportTripHistory.helpers'

const SEA_STALE_MS = 30_000
const CONTAINERS_PAGE_SIZE = 100

async function fetchAllOrderContainers(orderId: number): Promise<TransportOrderContainer[]> {
  const first = await transportOrderContainerService.getAll(orderId, {
    page: 1,
    per_page: CONTAINERS_PAGE_SIZE,
  })
  if (Array.isArray(first)) return first

  const items = [...getPaginatedItems(first)]
  const lastPage = first.meta?.last_page ?? 1
  for (let page = 2; page <= lastPage; page++) {
    const next = await transportOrderContainerService.getAll(orderId, {
      page,
      per_page: CONTAINERS_PAGE_SIZE,
    })
    items.push(...(Array.isArray(next) ? next : getPaginatedItems(next)))
  }
  return uniqueOrderContainers(items)
}

/** Expand-only Sea details: Order Containers (authoritative) + container-progress (enrichment). */
export function useTransportHistorySeaDetails(
  orderIds: number[],
  enabled: { containers?: boolean; progress?: boolean } = {}
) {
  const fetchContainers = Boolean(enabled.containers)
  const fetchProgress = Boolean(enabled.progress)
  const idsKey = [...new Set(orderIds.filter((id) => id > 0))].sort((a, b) => a - b).join(',')
  const uniqueIds = useMemo(
    () => (idsKey ? idsKey.split(',').map((id) => Number(id)) : []),
    [idsKey]
  )

  const containerQueries = useQueries({
    queries: uniqueIds.map((orderId) => ({
      queryKey: [...transportOrderKeys.containers(orderId), 'all-pages'] as const,
      queryFn: () => fetchAllOrderContainers(orderId),
      enabled: fetchContainers && orderId > 0,
      staleTime: SEA_STALE_MS,
    })),
  })

  const progressQueries = useQueries({
    queries: uniqueIds.map((orderId) => ({
      queryKey: transportOrderKeys.containerProgress(orderId),
      queryFn: () => transportOrderService.getContainerProgress(orderId),
      enabled: fetchProgress && orderId > 0,
      staleTime: SEA_STALE_MS,
    })),
  })

  const containers = useMemo(
    () => uniqueOrderContainers(containerQueries.flatMap((query) => query.data ?? [])),
    [containerQueries]
  )

  const progress = useMemo(
    () => mergeContainerProgress(progressQueries.map((query) => query.data)),
    [progressQueries]
  )

  return {
    containers,
    progress,
    isLoading:
      containerQueries.some((query) => query.isLoading) ||
      progressQueries.some((query) => query.isLoading),
  }
}
