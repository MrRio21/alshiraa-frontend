import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  Port,
  PortListParams,
  CreatePortInput,
  UpdatePortInput,
} from '../types/port.type'

export const portService = {
  getAll: async (params?: PortListParams): Promise<PaginatedResponse<Port>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Port>>('/ports', { params })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (
    id: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<Port> => {
    const res = await axiosInstance.get<Port>(`/ports/${id}`, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  create: async (data: CreatePortInput): Promise<Port> => {
    const res = await axiosInstance.post<Port>('/ports', data)
    return res.data
  },

  update: async (id: number, data: UpdatePortInput): Promise<Port> => {
    const res = await axiosInstance.put<Port>(`/ports/${id}`, data)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/ports/${id}`)
  },
}
