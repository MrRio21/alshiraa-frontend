import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import { shipmentChargeService } from '@/features/shipments/api/clearanceWorkflowServices'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  MarkPaymentRequestPaidInput,
  PaymentRequest,
  PaymentRequestListParams,
  UpdatePaymentRequestInput,
} from '../types/paymentRequest.type'
import { downloadAuthorizedFile } from '../utils/authorizedDownload'

function toMarkPaidFormData(data: MarkPaymentRequestPaidInput): FormData {
  const form = new FormData()
  form.append('_method', 'PUT')
  form.append('status', data.status)
  if (data.paid_from) form.append('paid_from', data.paid_from)
  if (data.notes != null && data.notes !== '') form.append('notes', data.notes)
  if (data.receipt instanceof File) form.append('receipt', data.receipt)
  return form
}

export const paymentRequestService = {
  list: async (
    params?: PaymentRequestListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<PaymentRequest>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<PaymentRequest>>(
      '/payment-requests',
      {
        params,
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (
    id: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaymentRequest> => {
    const res = await axiosInstance.get<PaymentRequest>(`/payment-requests/${id}`, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  update: async (
    id: number,
    data: UpdatePaymentRequestInput,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaymentRequest> => {
    const res = await axiosInstance.put<PaymentRequest>(`/payment-requests/${id}`, data, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  markPaid: async (
    id: number,
    data: MarkPaymentRequestPaidInput,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaymentRequest> => {
    if (data.receipt instanceof File) {
      const res = await axiosInstance.post<PaymentRequest>(
        `/payment-requests/${id}`,
        toMarkPaidFormData(data),
        {
          skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
          timeout: 120_000,
        }
      )
      return res.data
    }

    const payload: UpdatePaymentRequestInput = { status: 'paid' }
    if (data.paid_from) payload.paid_from = data.paid_from
    if (data.notes != null && data.notes !== '') payload.notes = data.notes

    const res = await axiosInstance.put<PaymentRequest>(`/payment-requests/${id}`, payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  downloadInvoice: async (request: PaymentRequest): Promise<Blob> => {
    const downloadUrl = request.shipment_charge?.invoice?.download_url
    if (downloadUrl) {
      return downloadAuthorizedFile(downloadUrl)
    }

    const shipmentId = request.shipment_id ?? request.shipment_charge?.shipment_id
    const chargeId = request.shipment_charge_id ?? request.shipment_charge?.id
    if (shipmentId && chargeId) {
      return shipmentChargeService.downloadInvoice(shipmentId, chargeId)
    }

    throw new Error('لا توجد فاتورة مرفقة')
  },
}
