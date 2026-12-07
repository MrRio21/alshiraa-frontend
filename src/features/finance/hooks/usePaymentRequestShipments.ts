import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import axios from 'axios'
import { shipmentKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { shipmentService } from '@/features/transport/api/shipmentService'
import type { Shipment } from '@/features/transport/types/shipment.type'
import { SHIPMENTS_SHOW_PERMISSION } from './usePaymentRequests'
import { paymentRequestShipmentId } from '../utils/paymentRequestDisplay'
import type { PaymentRequest } from '../types/paymentRequest.type'

export function usePaymentRequestShipments(requests: PaymentRequest[]) {
  const canShowShipments = useAuthStore((state) => state.hasPermission(SHIPMENTS_SHOW_PERMISSION))

  const ids = useMemo(() => {
    const unique = new Set<number>()
    for (const request of requests) {
      const hasTxn = Boolean(request.transaction_number?.trim())
      const hasClient = Boolean(
        request.client?.name_ar?.trim() || request.client?.name?.trim() || request.client?.name_en?.trim()
      )
      if (hasTxn && hasClient) continue
      const id = paymentRequestShipmentId(request)
      if (id) unique.add(id)
    }
    return [...unique]
  }, [requests])

  const queries = useQueries({
    queries: ids.map((id) => ({
      queryKey: shipmentKeys.detail(id),
      queryFn: () => shipmentService.getById(id, { skipGlobalErrorHandler: true }),
      enabled: canShowShipments && id > 0,
      staleTime: 60_000,
      retry: (count: number, error: unknown) => {
        if (axios.isAxiosError(error) && (error.response?.status === 403 || error.response?.status === 404)) {
          return false
        }
        return count < 1
      },
    })),
  })

  return useMemo(() => {
    const map = new Map<number, Shipment>()
    queries.forEach((query, index) => {
      if (query.data) map.set(ids[index], query.data)
    })
    return map
  }, [queries, ids])
}
