import { axiosInstance } from '@/lib/axios'
import { extractListSummary, normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { ClientInvoice, ClientInvoiceSummary } from '../types/clientInvoice.type'
import type { BillableYardExits, ReadyYardExits, YardInvoiceInput, YardInvoiceListParams, YardInvoiceOptions } from '../types/yardInvoice.type'
import { issuedInvoicesApi, previewInvoice } from './issuedInvoicesApi'

const BASE = '/accounting/yard-invoices'

/** Yard invoices (one client's exits from one yard), their notes and PDFs. */
export const yardInvoicesService = {
  ...issuedInvoicesApi(BASE, '/accounting/yard-invoice-notes'),

  list: async (params?: YardInvoiceListParams): Promise<PaginatedResponse<ClientInvoice> & { summary: ClientInvoiceSummary | null }> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientInvoice>>(BASE, { params })
    return { ...normalizePaginatedResponse(res.data), summary: extractListSummary<ClientInvoiceSummary>(res.data) }
  },

  options: async (): Promise<YardInvoiceOptions> => {
    const res = await axiosInstance.get<YardInvoiceOptions>(`${BASE}/options`)
    return res.data
  },

  /** One row per client and yard with exits to invoice. */
  ready: async (params: YardInvoiceListParams): Promise<PaginatedResponse<ReadyYardExits> & { summary: { without_client: number } | null }> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ReadyYardExits>>(`${BASE}/ready`, { params })
    return { ...normalizePaginatedResponse(res.data), summary: extractListSummary<{ without_client: number }>(res.data) }
  },

  billable: async (clientId: number, yardId: number, customerIdNumber?: string | null): Promise<BillableYardExits> => {
    const res = await axiosInstance.get<BillableYardExits>(`${BASE}/billable`, { params: { client_id: clientId, yard_id: yardId, customer_id_number: customerIdNumber || undefined } })
    return res.data
  },

  preview: (data: YardInvoiceInput): Promise<Blob> => previewInvoice(BASE, data),

  issue: async (data: YardInvoiceInput): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(BASE, data, { timeout: 60_000 })
    return res.data
  },
}
