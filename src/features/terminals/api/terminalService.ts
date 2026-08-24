import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  Terminal,
  TerminalListParams,
  CreateTerminalInput,
  UpdateTerminalInput,
} from '../types/terminal.type'

export const terminalService = {
  getAll: async (params?: TerminalListParams): Promise<PaginatedResponse<Terminal>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Terminal>>('/terminals', {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<Terminal> => {
    const res = await axiosInstance.get<Terminal>(`/terminals/${id}`)
    return res.data
  },

  create: async (data: CreateTerminalInput): Promise<Terminal> => {
    const res = await axiosInstance.post<Terminal>('/terminals', data)
    return res.data
  },

  update: async (id: number, data: UpdateTerminalInput): Promise<Terminal> => {
    const res = await axiosInstance.put<Terminal>(`/terminals/${id}`, data)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/terminals/${id}`)
  },
}
