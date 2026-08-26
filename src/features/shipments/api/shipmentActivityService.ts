import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse, PaginationParams } from '@/types/api.type'
import type { ShipmentActivityLog } from '../types/activity.type'

export const shipmentActivityService = {
  list: async (
    shipmentId: number,
    params?: PaginationParams
  ): Promise<PaginatedResponse<ShipmentActivityLog>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ShipmentActivityLog>>(
      `/shipments/${shipmentId}/activity`,
      { params: { per_page: 15, ...params }, skipGlobalErrorHandler: true }
    )
    return normalizePaginatedResponse(res.data)
  },
}
