import { axiosInstance } from '@/lib/axios'
import { extractListSummary, normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  BillableClientItems,
  ClientInvoice,
  ClientInvoiceInput,
  ClientInvoiceListParams,
  ClientInvoiceSummary,
  ShipmentToInvoice,
  ReadyToInvoiceParams,
  ReadyToInvoiceShipment,
} from '../types/clientInvoice.type'
import { issuedInvoicesApi, previewInvoice } from './issuedInvoicesApi'

const BASE = '/accounting/client-invoices'

/** Client invoices (one shipment each), their notes and PDFs. */
export const clientInvoicesService = {
  ...issuedInvoicesApi(BASE, '/accounting/client-invoice-notes'),

  list: async (params?: ClientInvoiceListParams): Promise<PaginatedResponse<ClientInvoice> & { summary: ClientInvoiceSummary | null }> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientInvoice>>(BASE, { params })
    return { ...normalizePaginatedResponse(res.data), summary: extractListSummary<ClientInvoiceSummary>(res.data) }
  },

  shipments: async (clientId: number): Promise<ShipmentToInvoice[]> => {
    const res = await axiosInstance.get<ShipmentToInvoice[]>(`${BASE}/shipments`, { params: { client_id: clientId } })
    return res.data
  },

  /** Every client's shipments with something to invoice, newest first. */
  ready: async (params: ReadyToInvoiceParams): Promise<PaginatedResponse<ReadyToInvoiceShipment>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ReadyToInvoiceShipment>>(`${BASE}/ready`, { params })
    return normalizePaginatedResponse(res.data)
  },

  billable: async (shipmentId: number): Promise<BillableClientItems> => {
    const res = await axiosInstance.get<BillableClientItems>(`${BASE}/billable`, { params: { shipment_id: shipmentId } })
    return res.data
  },

  preview: (data: ClientInvoiceInput): Promise<Blob> => previewInvoice(BASE, data),

  issue: async (data: ClientInvoiceInput): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(BASE, data, { timeout: 60_000 })
    return res.data
  },
}
