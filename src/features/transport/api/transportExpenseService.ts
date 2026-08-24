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
  UpdateTransportExpensePayload,
} from '../types/transportExpense.type'

const tripExpensesEndpoint = (tripId: number) => `/transport-trips/${tripId}/expenses`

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
} as const
