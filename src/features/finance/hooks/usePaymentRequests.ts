import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { paymentRequestKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { paymentRequestService } from '../api/paymentRequestService'
import type { PaymentRequestListParams } from '../types/paymentRequest.type'

export const PAYMENT_REQUESTS_INDEX_PERMISSION = 'payment-requests.index'
export const PAYMENT_REQUESTS_SHOW_PERMISSION = 'payment-requests.show'
export const PAYMENT_REQUESTS_UPDATE_PERMISSION = 'payment-requests.update'
export const SHIPMENT_CHARGES_SHOW_PERMISSION = 'shipment-charges.show'
export const SHIPMENTS_SHOW_PERMISSION = 'shipments.show'

export function usePaymentRequests(
  params?: PaymentRequestListParams,
  enabled = true
) {
  const canIndex = useAuthStore((state) => state.hasPermission(PAYMENT_REQUESTS_INDEX_PERMISSION))
  return useQuery({
    queryKey: paymentRequestKeys.list(params),
    queryFn: () =>
      paymentRequestService.list(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function usePaymentRequestShipments(
  params?: PaymentRequestListParams,
  enabled = true
) {
  const canIndex = useAuthStore((state) => state.hasPermission(PAYMENT_REQUESTS_INDEX_PERMISSION))
  return useQuery({
    queryKey: paymentRequestKeys.byShipment(params),
    queryFn: () =>
      paymentRequestService.listByShipment(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function usePaymentRequest(id: number | undefined, enabled = true) {
  const canShow = useAuthStore((state) => state.hasPermission(PAYMENT_REQUESTS_SHOW_PERMISSION))
  return useQuery({
    queryKey: paymentRequestKeys.detail(id ?? 0),
    queryFn: () => paymentRequestService.getById(id!, { skipGlobalErrorHandler: true }),
    enabled: enabled && canShow && id != null && id > 0,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && (error.response?.status === 403 || error.response?.status === 404)) {
        return false
      }
      return count < 1
    },
  })
}

export function useConfirmPaymentPreview(ids: number[], enabled = true) {
  const canUpdate = useAuthStore((state) =>
    state.hasPermission(PAYMENT_REQUESTS_UPDATE_PERMISSION)
  )
  const sorted = [...ids].filter((id) => id > 0).sort((a, b) => a - b)
  return useQuery({
    queryKey: paymentRequestKeys.confirmPreview(sorted),
    queryFn: () =>
      paymentRequestService.confirmPaymentPreview(sorted, { skipGlobalErrorHandler: true }),
    enabled: enabled && canUpdate && sorted.length > 0,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && (error.response?.status === 403 || error.response?.status === 400)) {
        return false
      }
      return count < 1
    },
  })
}
