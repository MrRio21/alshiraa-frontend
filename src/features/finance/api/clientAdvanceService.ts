import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ClientAdvance,
  ClientAdvanceListParams,
  CreateClientAdvancePayload,
} from '../types/clientAdvance.type'

export const clientAdvanceService = {
  list: async (
    params?: ClientAdvanceListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<ClientAdvance>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientAdvance>>(
      '/client-advances',
      { params, skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<ClientAdvance> => {
    const res = await axiosInstance.get<ClientAdvance>(`/client-advances/${id}`, {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  create: async (
    payload: CreateClientAdvancePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ClientAdvance> => {
    const res = await axiosInstance.post<ClientAdvance>('/client-advances', payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },
}
