import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { ClientReceipt, ClientReceiptInput, ClientReceiptListParams, OpenClientInvoices } from '../types/clientReceipt.type'

/** Multipart body (the attachment is optional). */
function toForm(data: ClientReceiptInput): FormData {
  const form = new FormData()
  if (data.yard_id) form.append('yard_id', String(data.yard_id))
  if (data.client_id) form.append('client_id', String(data.client_id))
  form.append('receipt_date', data.receipt_date)
  form.append('source', data.source)
  if (data.source === 'cash' && data.cash_account_id) form.append('cash_account_id', String(data.cash_account_id))
  if (data.description) form.append('description', data.description)
  data.allocations.forEach((allocation, index) => {
    form.append(`allocations[${index}][client_invoice_id]`, String(allocation.client_invoice_id))
    form.append(`allocations[${index}][amount]`, String(allocation.amount))
  })
  if (data.attachment) form.append('attachment', data.attachment)
  if (data.remove_attachment) form.append('remove_attachment', '1')
  return form
}

/** Client receipts (سند قبض) on client invoices; each side has its own address. */
const receiptsApi = (BASE: string) => ({
  list: async (params?: ClientReceiptListParams): Promise<PaginatedResponse<ClientReceipt>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientReceipt>>(BASE, { params })
    return normalizePaginatedResponse(res.data)
  },

  get: async (id: number): Promise<ClientReceipt> => {
    const res = await axiosInstance.get<ClientReceipt>(`${BASE}/${id}`)
    return res.data
  },

  openInvoices: async (clientId: number, receiptId?: number | null, yardId?: number | null): Promise<OpenClientInvoices> => {
    const res = await axiosInstance.get<OpenClientInvoices>(`${BASE}/open-invoices`, { params: { client_id: clientId, receipt_id: receiptId ?? undefined, yard_id: yardId ?? undefined } })
    return res.data
  },

  add: async (data: ClientReceiptInput): Promise<ClientReceipt> => {
    const res = await axiosInstance.post<ClientReceipt>(BASE, toForm(data), { timeout: 60_000 })
    return res.data
  },

  /** POST (multipart) so a new attachment can travel with the edit. */
  update: async (id: number, data: ClientReceiptInput): Promise<ClientReceipt> => {
    const res = await axiosInstance.post<ClientReceipt>(`${BASE}/${id}`, toForm({ ...data, client_id: undefined, yard_id: undefined }), { timeout: 60_000 })
    return res.data
  },

  cancel: async (id: number): Promise<ClientReceipt> => {
    const res = await axiosInstance.post<ClientReceipt>(`${BASE}/${id}/cancel`)
    return res.data
  },

  pdfPath: (id: number): string => `${BASE}/${id}/pdf`,
  attachmentPath: (id: number): string => `${BASE}/${id}/attachment`,
})

export const clientReceiptsService = receiptsApi('/accounting/client-receipts')
/** The yards' receipts: only the user's own yards. */
export const yardReceiptsService: typeof clientReceiptsService = receiptsApi('/accounting/yard-receipts')
