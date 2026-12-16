import { axiosInstance } from '@/lib/axios'
import { extractListSummary, normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  BillableClientItems,
  ClientInvoice,
  ClientInvoiceInput,
  ClientInvoiceListParams,
  ClientInvoiceNote,
  ClientInvoiceNoteInput,
  ClientInvoiceSummary,
  ShipmentToInvoice,
  ReadyToInvoiceParams,
  ReadyToInvoiceShipment,
} from '../types/clientInvoice.type'

const BASE = '/accounting/client-invoices'

/** A blob request's error body is JSON text: parse it so validation errors read as usual. */
async function withJsonBody(error: unknown): Promise<unknown> {
  const response = (error as { response?: { data?: unknown } })?.response
  if (response?.data instanceof Blob) {
    try {
      response.data = JSON.parse(await response.data.text())
    } catch {
      // not JSON
    }
  }
  return error
}

/** Client invoices (one shipment each), their notes and PDFs. */
export const clientInvoicesService = {
  list: async (params?: ClientInvoiceListParams): Promise<PaginatedResponse<ClientInvoice> & { summary: ClientInvoiceSummary | null }> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientInvoice>>(BASE, { params })
    return { ...normalizePaginatedResponse(res.data), summary: extractListSummary<ClientInvoiceSummary>(res.data) }
  },

  get: async (id: number): Promise<ClientInvoice> => {
    const res = await axiosInstance.get<ClientInvoice>(`${BASE}/${id}`)
    return res.data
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

  /** The watermarked preview PDF; nothing is saved. */
  preview: async (data: ClientInvoiceInput): Promise<Blob> => {
    try {
      const res = await axiosInstance.post<Blob>(`${BASE}/preview`, data, { responseType: 'blob', timeout: 120_000, skipGlobalErrorHandler: true })
      return res.data
    } catch (error) {
      throw await withJsonBody(error)
    }
  },

  issue: async (data: ClientInvoiceInput): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(BASE, data, { timeout: 60_000 })
    return res.data
  },

  cancel: async (id: number, reason: string | null): Promise<ClientInvoice> => {
    const res = await axiosInstance.post<ClientInvoice>(`${BASE}/${id}/cancel`, { reason })
    return res.data
  },

  /** The due date only: what the tax invoice prints never changes. */
  updateDueDate: async (id: number, dueDate: string): Promise<ClientInvoice> => {
    const res = await axiosInstance.patch<ClientInvoice>(`${BASE}/${id}/details`, { due_date: dueDate })
    return res.data
  },

  addNote: async (id: number, data: ClientInvoiceNoteInput): Promise<ClientInvoiceNote> => {
    const res = await axiosInstance.post<ClientInvoiceNote>(`${BASE}/${id}/notes`, data)
    return res.data
  },

  pdfPath: (id: number): string => `${BASE}/${id}/pdf`,
  notePdfPath: (noteId: number): string => `/accounting/client-invoice-notes/${noteId}/pdf`,
}
