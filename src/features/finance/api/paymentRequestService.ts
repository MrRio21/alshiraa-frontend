import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import { shipmentChargeService } from '@/features/shipments/api/clearanceWorkflowServices'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ConfirmPaymentPayload,
  ConfirmPaymentPreview,
  MarkPaymentRequestPaidInput,
  PaymentRequest,
  PaymentRequestListParams,
  PaymentRequestShipmentSummary,
  UpdatePaymentRequestInput,
} from '../types/paymentRequest.type'
import { downloadAuthorizedFile } from '../utils/authorizedDownload'
import { t } from '@/i18n/t'

function toMarkPaidFormData(data: MarkPaymentRequestPaidInput): FormData {
  const form = new FormData()
  form.append('_method', 'PUT')
  form.append('status', data.status)
  form.append('amount', String(data.amount))
  form.append('account_id', String(data.account_id))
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

  listByShipment: async (
    params?: PaymentRequestListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<PaymentRequestShipmentSummary>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<PaymentRequestShipmentSummary>>(
      '/payment-requests/by-shipment',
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

    const payload: UpdatePaymentRequestInput = {
      status: 'paid',
      amount: data.amount,
      account_id: data.account_id,
    }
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

    throw new Error(t('لا توجد فاتورة مرفقة'))
  },

  confirmPaymentPreview: async (
    ids: number[],
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ConfirmPaymentPreview> => {
    const res = await axiosInstance.get<
      ConfirmPaymentPreview | PaymentRequest[] | { data?: ConfirmPaymentPreview | PaymentRequest[] }
    >('/payment-requests/confirm-payment', {
      params: { ids },
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return normalizeConfirmPaymentPreview(res.data)
  },

  confirmPayment: async (
    payload: ConfirmPaymentPayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaymentRequest[]> => {
    if (payload.receipt instanceof File) {
      const form = new FormData()
      form.append('account_id', String(payload.account_id))
      if (payload.notes != null && payload.notes !== '') {
        form.append('notes', payload.notes)
      }
      form.append('receipt', payload.receipt)
      payload.items.forEach((item, index) => {
        form.append(`items[${index}][id]`, String(item.id))
        form.append(`items[${index}][amount]`, String(item.amount))
        if (item.notes != null && item.notes !== '') {
          form.append(`items[${index}][notes]`, item.notes)
        }
      })
      const res = await axiosInstance.post<PaymentRequest[] | { data?: PaymentRequest[] }>(
        '/payment-requests/confirm-payment',
        form,
        {
          skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
          timeout: 120_000,
        }
      )
      const raw = res.data
      if (Array.isArray(raw)) return raw
      if (raw && typeof raw === 'object' && Array.isArray(raw.data)) return raw.data
      return []
    }

    const res = await axiosInstance.post<PaymentRequest[] | { data?: PaymentRequest[] }>(
      '/payment-requests/confirm-payment',
      {
        account_id: payload.account_id,
        notes: payload.notes || undefined,
        items: payload.items,
      },
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    const raw = res.data
    if (Array.isArray(raw)) return raw
    if (raw && typeof raw === 'object' && Array.isArray(raw.data)) return raw.data
    return []
  },
}

function normalizeConfirmPaymentPreview(raw: unknown): ConfirmPaymentPreview {
  const empty: ConfirmPaymentPreview = { items: [] }

  if (!raw || typeof raw !== 'object') return empty

  // Legacy: bare array of payment requests
  if (Array.isArray(raw)) {
    return { items: raw as PaymentRequest[] }
  }

  const envelope = raw as Record<string, unknown>
  const payload =
    envelope.items == null && envelope.data != null && typeof envelope.data === 'object'
      ? (envelope.data as Record<string, unknown>)
      : envelope

  if (Array.isArray(payload)) {
    return { items: payload as PaymentRequest[] }
  }

  const items = Array.isArray(payload.items) ? (payload.items as PaymentRequest[]) : []

  return { items }
}
