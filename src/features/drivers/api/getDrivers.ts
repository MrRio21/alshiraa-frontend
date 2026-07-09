import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { Driver } from '../types/driver.type'

export type GetDriversResponse = PaginatedResponse<Driver>

export const getDrivers = async (page = 1): Promise<GetDriversResponse> => {
  const response = await axiosInstance.get<LaravelPaginatedPayload<Driver>>('/drivers', {
    params: { page },
  })
  return normalizePaginatedResponse(response.data)
}
