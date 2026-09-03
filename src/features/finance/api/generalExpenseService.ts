import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CreateGeneralExpensePayload,
  GeneralExpense,
  GeneralExpenseListParams,
} from '../types/generalExpense.type'

export const generalExpenseService = {
  list: async (
    params?: GeneralExpenseListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<GeneralExpense>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<GeneralExpense>>(
      '/general-expenses',
      { params, skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<GeneralExpense> => {
    const res = await axiosInstance.get<GeneralExpense>(`/general-expenses/${id}`, {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  create: async (
    payload: CreateGeneralExpensePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<GeneralExpense> => {
    const res = await axiosInstance.post<GeneralExpense>('/general-expenses', payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },
}
