import { axiosInstance } from '@/lib/axios'
import {
  normalizeListResponse,
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  AttachTransportOrderContainerPayload,
  TransportOrderContainer,
} from '../types/transportOrder.type'

const containersEndpoint = (orderId: number) => `/transport-orders/${orderId}/containers`

export const transportOrderContainerService = {
  getAll: async (
    orderId: number,
    params?: { page?: number; per_page?: number }
  ): Promise<PaginatedResponse<TransportOrderContainer> | TransportOrderContainer[]> => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<TransportOrderContainer> | TransportOrderContainer[]
    >(containersEndpoint(orderId), { params })
    if (Array.isArray(res.data)) {
      return normalizeListResponse(res.data)
    }
    return normalizePaginatedResponse(res.data as LaravelPaginatedPayload<TransportOrderContainer>)
  },

  attach: async (
    orderId: number,
    payload: AttachTransportOrderContainerPayload
  ): Promise<TransportOrderContainer> => {
    const res = await axiosInstance.post<TransportOrderContainer>(
      containersEndpoint(orderId),
      payload
    )
    return res.data
  },

  detach: async (orderId: number, containerId: number): Promise<void> => {
    await axiosInstance.delete(`${containersEndpoint(orderId)}/${containerId}`)
  },
} as const
