import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import { downloadAuthorizedFile } from '../utils/authorizedDownload'
import type {
  ClientInvoice,
  ClientInvoiceListParams,
  CollectClientInvoicePayload,
  IssueClientInvoicePayload,
} from '../types/clientInvoice.type'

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
  ): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(
      `/client-invoices/${id}/collect`,
      payload,
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },

  print: async (id: number): Promise<Blob> => {
    return downloadAuthorizedFile(`/client-invoices/${id}/print`)
  },
}
