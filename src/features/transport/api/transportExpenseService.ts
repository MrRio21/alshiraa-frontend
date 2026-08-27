import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ApproveTransportExpensePayload,
  CancelTransportExpensePayload,
  CreateTransportExpensePayload,
  TransportExpense,
  TransportExpenseListParams,
  TransportExpenseReceiptDownloadResult,
  UpdateTransportExpensePayload,
} from '../types/transportExpense.type'
import { parseContentDispositionFilename } from '../utils/transportPod.helpers'
import { buildExpenseReceiptFallbackFilename } from '../utils/transportExpense.helpers'

const tripExpensesEndpoint = (tripId: number) => `/transport-trips/${tripId}/expenses`

const receiptEndpoint = (tripId: number, expenseId: number) =>
  `${tripExpensesEndpoint(tripId)}/${expenseId}/receipt`

export const transportExpenseService = {
  getAll: async (
    tripId: number,
    params?: TransportExpenseListParams
  ): Promise<PaginatedResponse<TransportExpense>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<TransportExpense>>(
      tripExpensesEndpoint(tripId),
      { params }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (tripId: number, expenseId: number): Promise<TransportExpense> => {
    const res = await axiosInstance.get<TransportExpense>(
      `${tripExpensesEndpoint(tripId)}/${expenseId}`
    )
    return res.data
  },

  create: async (
    tripId: number,
    payload: CreateTransportExpensePayload
  ): Promise<TransportExpense> => {
    const res = await axiosInstance.post<TransportExpense>(tripExpensesEndpoint(tripId), payload)
    return res.data
  },

  update: async (
    tripId: number,
    expenseId: number,
    payload: UpdateTransportExpensePayload
  ): Promise<TransportExpense> => {
    const res = await axiosInstance.patch<TransportExpense>(
      `${tripExpensesEndpoint(tripId)}/${expenseId}`,
      payload
    )
    return res.data
  },

  remove: async (tripId: number, expenseId: number): Promise<void> => {
    await axiosInstance.delete(`${tripExpensesEndpoint(tripId)}/${expenseId}`)
  },

  approve: async (
    tripId: number,
    expenseId: number,
    payload: ApproveTransportExpensePayload = {}
  ): Promise<TransportExpense> => {
    const res = await axiosInstance.post<TransportExpense>(
      `${tripExpensesEndpoint(tripId)}/${expenseId}/approve`,
      payload
    )
    return res.data
  },

  cancel: async (
    tripId: number,
    expenseId: number,
    payload?: CancelTransportExpensePayload
  ): Promise<TransportExpense> => {
    const res = await axiosInstance.post<TransportExpense>(
      `${tripExpensesEndpoint(tripId)}/${expenseId}/cancel`,
      payload ?? {}
    )
    return res.data
  },

  uploadReceipt: async (
    tripId: number,
    expenseId: number,
    file: File
  ): Promise<TransportExpense> => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<TransportExpense>(receiptEndpoint(tripId, expenseId), form, {
      timeout: 60_000,
    })
    return res.data
  },

  removeReceipt: async (tripId: number, expenseId: number): Promise<TransportExpense> => {
    const res = await axiosInstance.delete<TransportExpense>(receiptEndpoint(tripId, expenseId))
    return res.data
  },

  downloadReceipt: async (
    tripId: number,
    expenseId: number
  ): Promise<TransportExpenseReceiptDownloadResult> => {
    const res = await axiosInstance.get<Blob>(receiptEndpoint(tripId, expenseId), {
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
} as const
