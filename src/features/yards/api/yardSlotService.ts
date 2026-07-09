import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { YardSlot, CreateYardSlotInput, UpdateYardSlotInput } from '../types/yardSlot.type'

function endpoint(yardId: number) {
  return `/yards/${yardId}/yard-slots`
}

export const yardSlotService = {
  getAll: async (yardId: number, params?: Record<string, unknown>): Promise<PaginatedResponse<YardSlot>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<YardSlot>>(endpoint(yardId), {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (yardId: number, id: number): Promise<YardSlot> => {
    const res = await axiosInstance.get<YardSlot>(`${endpoint(yardId)}/${id}`)
    return res.data
  },

  create: async (yardId: number, data: CreateYardSlotInput): Promise<YardSlot> => {
    const res = await axiosInstance.post<YardSlot>(endpoint(yardId), data)
    return res.data
  },

  update: async (yardId: number, id: number, data: UpdateYardSlotInput): Promise<YardSlot> => {
    const res = await axiosInstance.put<YardSlot>(`${endpoint(yardId)}/${id}`, data)
    return res.data
  },

  remove: async (yardId: number, id: number): Promise<void> => {
    await axiosInstance.delete(`${endpoint(yardId)}/${id}`)
  },
}
