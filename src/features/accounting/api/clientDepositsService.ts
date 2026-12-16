import { axiosInstance } from '@/lib/axios'
import { extractListSummary, normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { ClientDeposit, ClientDepositInput, ClientDepositListParams, ClientDepositSummary, ClientDepositType } from '../types/clientDeposit.type'

const BASE = '/accounting/client-deposits'

/** Multipart body (the attachment is optional). */
function toForm(data: ClientDepositInput): FormData {
  const form = new FormData()
  if (data.client_id) form.append('client_id', String(data.client_id))
  form.append('deposit_date', data.deposit_date)
  form.append('amount', String(data.amount))
  form.append('cash_account_id', String(data.cash_account_id))
  if (data.description) form.append('description', data.description)
  if (data.attachment) form.append('attachment', data.attachment)
  if (data.remove_attachment) form.append('remove_attachment', '1')
  return form
}

/** Client deposits (أمانات العملاء): receipts and refunds. */
export const clientDepositsService = {
  list: async (params?: ClientDepositListParams): Promise<PaginatedResponse<ClientDeposit> & { summary: ClientDepositSummary | null }> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientDeposit>>(BASE, { params })
    return { ...normalizePaginatedResponse(res.data), summary: extractListSummary<ClientDepositSummary>(res.data) }
  },

  get: async (id: number): Promise<ClientDeposit> => {
    const res = await axiosInstance.get<ClientDeposit>(`${BASE}/${id}`)
    return res.data
  },

  balance: async (clientId: number): Promise<string | null> => {
    const res = await axiosInstance.get<{ client_id: number; balance: string | null }>(`${BASE}/balance`, { params: { client_id: clientId } })
    return res.data.balance
  },

  add: async (type: ClientDepositType, data: ClientDepositInput): Promise<ClientDeposit> => {
    const res = await axiosInstance.post<ClientDeposit>(`${BASE}/${type === 'receipt' ? 'receipts' : 'refunds'}`, toForm(data), { timeout: 60_000 })
    return res.data
  },

  /** POST (multipart) so a new attachment can travel with the edit. */
  update: async (id: number, data: ClientDepositInput): Promise<ClientDeposit> => {
    const res = await axiosInstance.post<ClientDeposit>(`${BASE}/${id}`, toForm({ ...data, client_id: undefined }), { timeout: 60_000 })
    return res.data
  },

  cancel: async (id: number): Promise<ClientDeposit> => {
    const res = await axiosInstance.post<ClientDeposit>(`${BASE}/${id}/cancel`)
    return res.data
  },

  attachmentPath: (id: number): string => `${BASE}/${id}/attachment`,
}
