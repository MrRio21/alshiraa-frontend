import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { CashTransfer, CashTransferInput, CashTransferListParams, TransferAccountOption } from '../types/cashTransfer.type'

/** Multipart body (the attachment is optional). */
function toForm(data: CashTransferInput): FormData {
  const form = new FormData()
  if (data.yard_id) form.append('yard_id', String(data.yard_id))
  form.append('transfer_date', data.transfer_date)
  form.append('from_account_id', String(data.from_account_id))
  form.append('to_account_id', String(data.to_account_id))
  form.append('amount', data.amount)
  if (data.fee) form.append('fee', data.fee)
  if (data.reference) form.append('reference', data.reference)
  if (data.description) form.append('description', data.description)
  if (data.attachment) form.append('attachment', data.attachment)
  return form
}

/** Cash transfers (تحويل نقدية) between treasuries, banks and wallets; each side has its own address. */
const transfersApi = (BASE: string) => ({
  list: async (params?: CashTransferListParams): Promise<PaginatedResponse<CashTransfer>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<CashTransfer>>(BASE, { params })
    return normalizePaginatedResponse(res.data)
  },

  accounts: async (): Promise<TransferAccountOption[]> => {
    const res = await axiosInstance.get<TransferAccountOption[]>(`${BASE}/accounts`)
    return res.data
  },

  add: async (data: CashTransferInput): Promise<CashTransfer> => {
    const res = await axiosInstance.post<CashTransfer>(BASE, toForm(data), { timeout: 60_000 })
    return res.data
  },

  cancel: async (id: number, reason: string): Promise<CashTransfer> => {
    const res = await axiosInstance.post<CashTransfer>(`${BASE}/${id}/cancel`, { reason })
    return res.data
  },

  pdfPath: (id: number): string => `${BASE}/${id}/pdf`,
  attachmentPath: (id: number): string => `${BASE}/${id}/attachment`,
})

export const cashTransfersService = transfersApi('/accounting/cash-transfers')
/** Transfers between the accounts the yards may use. */
export const yardTransfersService: typeof cashTransfersService = transfersApi('/accounting/yard-transfers')
/** Transfers between transport and a yard; each side lists them with its own. */
export const sideTransfersService: Pick<typeof cashTransfersService, 'accounts' | 'add' | 'cancel'> = transfersApi('/accounting/side-transfers')
