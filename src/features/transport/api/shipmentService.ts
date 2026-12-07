import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { Shipment, ShipmentListParams } from '../types/shipment.type'

/** Shipment reads. Transport intake (`transport/shipments`) opens and edits shipments. */
export const shipmentService = {
  getAll: async (
    params?: ShipmentListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<Shipment>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Shipment>>('/shipments', {
      params,
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (
    id: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<Shipment> => {
    const res = await axiosInstance.get<Shipment>(`/shipments/${id}`, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },
}
