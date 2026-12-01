import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { DriverTrip, DriverTripScope } from '../types/driverTrip.type'

const ENDPOINT = '/driver/trips'

/** "My trips" for the signed-in driver. */
export const driverTripService = {
  getAll: async (params: { scope: DriverTripScope; page?: number; per_page?: number }): Promise<
    PaginatedResponse<DriverTrip>
  > => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<DriverTrip>>(ENDPOINT, { params })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<DriverTrip> => {
    const res = await axiosInstance.get<DriverTrip>(`${ENDPOINT}/${id}`)
    return res.data
  },

  advance: async (id: number, stepId: number, notes?: string): Promise<DriverTrip> => {
    const res = await axiosInstance.post<DriverTrip>(`${ENDPOINT}/${id}/advance`, {
      step_id: stepId,
      notes: notes?.trim() || null,
    })
    return res.data
  },
} as const
