import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { YardWalkIn, YardWalkInListParams, YardWalkInLookup } from '../types/yardWalkIn.type'

export const yardWalkInService = {
  list: async (params: YardWalkInListParams): Promise<PaginatedResponse<YardWalkIn>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<YardWalkIn>>('/yard-walk-ins', { params })
    return normalizePaginatedResponse(res.data)
  },

  lookup: async (idNumber: string): Promise<YardWalkInLookup> => {
    const res = await axiosInstance.get<YardWalkInLookup>('/yard-walk-ins/lookup', { params: { id_number: idNumber } })
    return res.data
  },
}
