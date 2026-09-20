import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import { downloadAuthorizedFile } from '../utils/authorizedDownload'
import type {
  ClearanceReadyToIssueItem,
  ClearanceReadyToIssueParams,
  BrokerCommissionListParams,
  ClientInvoice,
  ClientInvoiceListParams,
  CollectClientInvoicePayload,
  CollectClientInvoiceResult,
  IssueClientInvoicePayload,
  IssueCombinedClientInvoicePayload,
  PayBrokerCommissionPayload,
  ShipmentInvoiceBoardCard,
  ShipmentInvoiceBoardParams,
  UnexportedClearanceInvoiceParams,
} from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

async function blobAsJsonErrorMessage(blob: Blob, fallback: string): Promise<string> {
  try {
    const text = await blob.text()
    const parsed = JSON.parse(text) as { message?: string }
    if (parsed.message?.trim()) return parsed.message
  } catch {
    // not JSON
  }
  return fallback
}

export const clientInvoiceService = {
  list: async (
    params?: ClientInvoiceListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<ClientInvoice>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientInvoice>>(
      '/client-invoices',
      {
        params,
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }
    )
    return normalizePaginatedResponse(res.data)
  },

  listUnexportedClearance: async (
    params?: UnexportedClearanceInvoiceParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<ClientInvoice>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientInvoice>>(
      '/client-invoices/clearance/unexported',
      {
        params,
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }
    )
    return normalizePaginatedResponse(res.data)
  },

  listClearanceReadyToIssue: async (
    params?: ClearanceReadyToIssueParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<ClearanceReadyToIssueItem>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClearanceReadyToIssueItem>>(
      '/client-invoices/clearance/ready-to-issue',
      {
        params,
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }
    )
    return normalizePaginatedResponse(res.data)
  },

  /** Invoice board grouped by shipment — GET /client-invoices/by-shipment */
  listByShipment: async (
    params?: ShipmentInvoiceBoardParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<ShipmentInvoiceBoardCard>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ShipmentInvoiceBoardCard>>(
      '/client-invoices/by-shipment',
      {
        params,
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }
    )
    return normalizePaginatedResponse(res.data)
  },

  listBrokerCommissions: async (
    params?: BrokerCommissionListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<ClientInvoice>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientInvoice>>(
      '/client-invoices/broker-commissions',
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
  ): Promise<ClientInvoice> => {
    const res = await axiosInstance.get<ClientInvoice>(`/client-invoices/${id}`, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  issueClearance: async (
    shipmentId: number,
    payload?: IssueClientInvoicePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(
      `/shipments/${shipmentId}/invoices`,
      payload ?? {},
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },

  issueCombined: async (
    shipmentId: number,
    payload?: IssueCombinedClientInvoicePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(
      `/shipments/${shipmentId}/invoices/combined`,
      payload ?? {},
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },

  issueTransport: async (
    transportOrderId: number,
    payload?: IssueClientInvoicePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(
      `/transport-orders/${transportOrderId}/invoices`,
      payload ?? {},
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },

  issueYard: async (
    yardExitId: number,
    payload?: IssueClientInvoicePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(
      `/yard-exits/${yardExitId}/invoices`,
      payload ?? {},
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },

  collect: async (
    id: number,
    payload: CollectClientInvoicePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<CollectClientInvoiceResult> => {
    const printReceipt = payload.print !== false
    const body = {
      account_id: payload.account_id,
      amount: payload.amount,
      paid_at: payload.paid_at,
      notes: payload.notes,
      print: printReceipt,
      download: payload.download === true ? true : undefined,
    }

    if (printReceipt) {
      const res = await axiosInstance.post<Blob>(`/client-invoices/${id}/collect`, body, {
        responseType: 'blob',
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
        timeout: 120_000,
      })
      const blob = res.data
      const contentType = String(res.headers['content-type'] ?? blob.type ?? '')
      if (contentType.includes('application/json')) {
        throw new Error(await blobAsJsonErrorMessage(blob, t('تعذر تحصيل الفاتورة')))
      }
      return { kind: 'receipt', receipt: blob }
    }

    const res = await axiosInstance.post<ClientInvoice>(`/client-invoices/${id}/collect`, body, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return { kind: 'invoice', invoice: res.data }
  },

  payBrokerCommission: async (
    id: number,
    payload: PayBrokerCommissionPayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(
      `/client-invoices/${id}/broker-commission/pay`,
      {
        account_id: payload.account_id,
        amount: payload.amount,
        paid_at: payload.paid_at,
        notes: payload.notes,
      },
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },

  /** Open PDF. Pass markExported/download to also leave the unexported queue. */
  print: async (
    id: number,
    options?: { markExported?: boolean; download?: boolean }
  ): Promise<Blob> => {
    return downloadAuthorizedFile(`/client-invoices/${id}/print`, {
      mark_exported: options?.markExported ? 1 : undefined,
      download: options?.download ? 1 : undefined,
    })
  },

  /** Collection receipt PDF for one payment. */
  printPayment: async (
    invoiceId: number,
    paymentId: number,
    options?: { download?: boolean }
  ): Promise<Blob> => {
    return downloadAuthorizedFile(
      `/client-invoices/${invoiceId}/payments/${paymentId}/print`,
      {
        download: options?.download ? 1 : undefined,
      }
    )
  },

  markExported: async (
    id: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(
      `/client-invoices/${id}/mark-exported`,
      {},
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },
}
