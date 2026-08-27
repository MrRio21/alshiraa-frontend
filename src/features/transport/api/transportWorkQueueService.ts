import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  SetExpectedDeparturePayload,
  TransportWorkQueueItem,
  TransportWorkQueueListParams,
} from '../types/transportWorkQueue.type'

const ENDPOINT = '/transport/work-queue'

export const transportWorkQueueService = {
  getAll: async (
    params?: TransportWorkQueueListParams
  ): Promise<PaginatedResponse<TransportWorkQueueItem>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<TransportWorkQueueItem>>(
      ENDPOINT,
      { params }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (shipmentId: number): Promise<TransportWorkQueueItem> => {
    const res = await axiosInstance.get<TransportWorkQueueItem>(`${ENDPOINT}/${shipmentId}`)
    return res.data
  },

  markWorking: async (shipmentId: number): Promise<TransportWorkQueueItem> => {
    const res = await axiosInstance.post<TransportWorkQueueItem>(
      `${ENDPOINT}/${shipmentId}/mark-working`
    )
    return res.data
  },

  setExpectedDeparture: async (
    shipmentId: number,
    payload: SetExpectedDeparturePayload
  ): Promise<TransportWorkQueueItem> => {
    const res = await axiosInstance.put<TransportWorkQueueItem>(
      `${ENDPOINT}/${shipmentId}/expected-departure`,
      payload
    )
    return res.data
  },
} as const
