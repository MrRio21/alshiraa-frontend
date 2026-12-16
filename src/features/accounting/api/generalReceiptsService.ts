import { axiosInstance } from '@/lib/axios'
import { extractListSummary, normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { GeneralReceipt, GeneralReceiptInput, GeneralReceiptListParams, GeneralReceiptOptions, GeneralReceiptSummary } from '../types/generalReceipt.type'

const BASE = '/accounting/general-receipts'

/** Multipart body (the attachment is optional). */
function toForm(data: GeneralReceiptInput): FormData {
  const form = new FormData()
  form.append('type', data.type)
  form.append('receipt_date', data.receipt_date)
  form.append('cash_account_id', String(data.cash_account_id))
  form.append('credit_account_id', String(data.credit_account_id))
  form.append('amount', data.amount)
  form.append('is_taxable', data.is_taxable ? '1' : '0')
  if (data.payer_name) form.append('payer_name', data.payer_name)
  if (data.reference) form.append('reference', data.reference)
  if (data.description) form.append('description', data.description)
  if (data.attachment) form.append('attachment', data.attachment)
  return form
}

/** General receipts (سند قبض عام): other income and partners' deposits. */
export const generalReceiptsService = {
  list: async (params?: GeneralReceiptListParams): Promise<PaginatedResponse<GeneralReceipt> & { summary: GeneralReceiptSummary | null }> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<GeneralReceipt>>(BASE, { params })
    return { ...normalizePaginatedResponse(res.data), summary: extractListSummary<GeneralReceiptSummary>(res.data) }
  },

  options: async (): Promise<GeneralReceiptOptions> => {
    const res = await axiosInstance.get<GeneralReceiptOptions>(`${BASE}/options`)
    return res.data
  },

  add: async (data: GeneralReceiptInput): Promise<GeneralReceipt> => {
    const res = await axiosInstance.post<GeneralReceipt>(BASE, toForm(data), { timeout: 60_000 })
    return res.data
  },

  cancel: async (id: number, reason: string): Promise<GeneralReceipt> => {
    const res = await axiosInstance.post<GeneralReceipt>(`${BASE}/${id}/cancel`, { reason })
    return res.data
  },

  pdfPath: (id: number): string => `${BASE}/${id}/pdf`,
  attachmentPath: (id: number): string => `${BASE}/${id}/attachment`,
}
