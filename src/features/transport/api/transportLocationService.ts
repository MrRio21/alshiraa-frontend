import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  TransportLocation,
  TransportLocationListParams,
} from '../types/transportLocation.type'

const ENDPOINT = '/transport-locations'

export const transportLocationService = {
  getAll: async (
    params?: TransportLocationListParams
  ): Promise<PaginatedResponse<TransportLocation>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<TransportLocation>>(ENDPOINT, {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<TransportLocation> => {
    const res = await axiosInstance.get<TransportLocation>(`${ENDPOINT}/${id}`)
    return res.data
  },
} as const
