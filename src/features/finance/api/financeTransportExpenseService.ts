import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CreateFinanceVehicleTransportExpensePayload,
  FinanceTransportExpense,
  FinanceTransportExpenseListParams,
  PostFinanceTransportExpenseJournalPayload,
} from '../types/financeTransportExpense.type'
import type { TransportExpenseReceiptDownloadResult } from '@/features/transport/types/transportExpense.type'
import { parseContentDispositionFilename } from '@/features/transport/utils/transportPod.helpers'
import { buildExpenseReceiptFallbackFilename } from '@/features/transport/utils/transportExpense.helpers'

const endpoint = '/finance/transport-expenses'

export const financeTransportExpenseService = {
  list: async (
    params?: FinanceTransportExpenseListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<FinanceTransportExpense>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<FinanceTransportExpense>>(
      endpoint,
      { params, skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return normalizePaginatedResponse(res.data)
  },

  postJournal: async (
    expenseId: number,
    payload: PostFinanceTransportExpenseJournalPayload
  ): Promise<FinanceTransportExpense> => {
    const res = await axiosInstance.post<FinanceTransportExpense>(
      `${endpoint}/${expenseId}/journal`,
      payload,
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },

  createVehicle: async (
    payload: CreateFinanceVehicleTransportExpensePayload
  ): Promise<FinanceTransportExpense> => {
    const res = await axiosInstance.post<FinanceTransportExpense>(
      endpoint,
      payload,
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },

  uploadReceipt: async (expenseId: number, file: File): Promise<FinanceTransportExpense> => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<FinanceTransportExpense>(
      `${endpoint}/${expenseId}/receipt`,
      form,
      { timeout: 60_000, skipGlobalErrorHandler: true }
    )
    return res.data
  },

  downloadReceipt: async (expenseId: number): Promise<TransportExpenseReceiptDownloadResult> => {
    const res = await axiosInstance.get<Blob>(`${endpoint}/${expenseId}/receipt`, {
      responseType: 'blob',
      timeout: 60_000,
      skipGlobalErrorHandler: true,
    })
    const disposition = res.headers['content-disposition'] as string | undefined
    const mimeType = (res.headers['content-type'] as string | undefined) ?? res.data.type
    const filename =
      parseContentDispositionFilename(disposition) ??
      buildExpenseReceiptFallbackFilename(expenseId, mimeType)
    return { blob: res.data, filename, mimeType }
  },
}
