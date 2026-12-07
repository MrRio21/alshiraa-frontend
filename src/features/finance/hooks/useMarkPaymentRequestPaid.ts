import { useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { notificationKeys, paymentRequestKeys, shipmentKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { invalidateShipmentLists } from '@/features/transport/hooks/useShipments'
import { paymentRequestService } from '../api/paymentRequestService'
import { PAYMENT_REQUEST_ERROR_MESSAGES } from '../utils/paymentRequestLabels'
import { paymentRequestShipmentId } from '../utils/paymentRequestDisplay'
import type {
  ConfirmPaymentPayload,
  MarkPaymentRequestPaidInput,
  PaymentRequest,
} from '../types/paymentRequest.type'
import { t } from '@/i18n/t'

function humanPaymentError(error: unknown, fallback: string): string {
  const fields = getValidationErrors(error)
  if (fields) {
    const first = Object.values(fields).flat()[0]
    if (first) return PAYMENT_REQUEST_ERROR_MESSAGES[first] ?? first
  }
  const raw = getErrorMessage(error, fallback)
  return PAYMENT_REQUEST_ERROR_MESSAGES[raw] ?? raw
}

function invalidateAfterPaid(queryClient: ReturnType<typeof useQueryClient>, request: PaymentRequest) {
  const shipmentId = paymentRequestShipmentId(request)
  queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
  queryClient.invalidateQueries({ queryKey: paymentRequestKeys.detail(request.id) })
  queryClient.invalidateQueries({ queryKey: notificationKeys.all })
  if (shipmentId) {
    queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
    queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
    queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
    queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
  }
  invalidateShipmentLists(queryClient)
}

export function useMarkPaymentRequestPaid() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number
      data: MarkPaymentRequestPaidInput
    }) => paymentRequestService.markPaid(id, data, { skipGlobalErrorHandler: true }),
    onSuccess: (request) => {
      invalidateAfterPaid(queryClient, request)
      toast.success(t('تم تسجيل السداد بنجاح'))
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لتسجيل السداد'))
        return
      }
      toast.error(humanPaymentError(error, t('تعذر تسجيل السداد')))
    },
  })
}

/** Marks several payment requests paid sequentially (shared account; per-row amount). */
export function useMarkPaymentRequestsPaidBatch() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      items,
    }: {
      items: Array<{ id: number; data: MarkPaymentRequestPaidInput }>
    }) => {
      const results: PaymentRequest[] = []
      for (const item of items) {
        const request = await paymentRequestService.markPaid(item.id, item.data, {
          skipGlobalErrorHandler: true,
        })
        results.push(request)
      }
      return results
    },
    onSuccess: (requests) => {
      for (const request of requests) {
        invalidateAfterPaid(queryClient, request)
      }
      toast.success(
        requests.length > 1
          ? `تم تسجيل سداد ${requests.length} طلبات بنجاح`
          : t('تم تسجيل السداد بنجاح')
      )
    },
    onError: (error: unknown) => {
      queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لتسجيل السداد'))
        return
      }
      toast.error(humanPaymentError(error, t('تعذر تسجيل سداد بعض الطلبات — حدّث القائمة')))
    },
  })
}

export function useConfirmPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ConfirmPaymentPayload) =>
      paymentRequestService.confirmPayment(payload, { skipGlobalErrorHandler: true }),
    onSuccess: (requests) => {
      for (const request of requests) {
        invalidateAfterPaid(queryClient, request)
      }
      toast.success(
        requests.length > 1
          ? `تم تسجيل سداد ${requests.length} طلبات بنجاح`
          : t('تم تسجيل السداد بنجاح')
      )
    },
    onError: (error: unknown) => {
      queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لتسجيل السداد'))
        return
      }
      toast.error(humanPaymentError(error, t('تعذر تأكيد السداد')))
    },
  })
}
