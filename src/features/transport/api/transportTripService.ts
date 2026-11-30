import { axiosInstance } from '@/lib/axios'
import {
  normalizeListResponse,
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  AssignTransportTripPayload,
  CancelTransportTripPayload,
  CreateTransportTripPayload,
  TransitionTransportTripPayload,
  TransportTrip,
  TransportTripHistoryCounts,
  TransportTripHistoryParams,
  TransportTripHistoryRow,
  TransportTripListParams,
  TransportTripStatusLog,
  UpdateTransportTripPayload,
} from '../types/transportTrip.type'

const ENDPOINT = '/transport-trips'

export const transportTripService = {
  /** Trips history, paginated by transaction; tabs and counts come from the server. */
  getHistory: async (
    params: TransportTripHistoryParams
  ): Promise<PaginatedResponse<TransportTripHistoryRow> & { counts: TransportTripHistoryCounts }> => {
    const res = await axiosInstance.get<
      LaravelPaginatedPayload<TransportTripHistoryRow> & {
        counts?: TransportTripHistoryCounts
        data?: { counts?: TransportTripHistoryCounts }
      }
    >('/transport/trip-history', { params })
    const raw = res.data as {
      counts?: TransportTripHistoryCounts
      data?: { counts?: TransportTripHistoryCounts }
    }
    const counts = raw?.counts ?? raw?.data?.counts ?? { active: 0, completed: 0 }
    return { ...normalizePaginatedResponse(res.data), counts }
  },

  getAll: async (
    params?: TransportTripListParams
  ): Promise<PaginatedResponse<TransportTrip>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<TransportTrip>>(ENDPOINT, {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<TransportTrip> => {
    const res = await axiosInstance.get<TransportTrip>(`${ENDPOINT}/${id}`)
    return res.data
  },

  create: async (payload: CreateTransportTripPayload): Promise<TransportTrip> => {
    const res = await axiosInstance.post<TransportTrip>(ENDPOINT, payload)
    return res.data
  },

  update: async (id: number, payload: UpdateTransportTripPayload): Promise<TransportTrip> => {
    const res = await axiosInstance.put<TransportTrip>(`${ENDPOINT}/${id}`, payload)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`${ENDPOINT}/${id}`)
  },

  assign: async (id: number, payload: AssignTransportTripPayload): Promise<TransportTrip> => {
    const res = await axiosInstance.post<TransportTrip>(`${ENDPOINT}/${id}/assign`, payload)
    return res.data
  },

  transition: async (
    id: number,
    payload: TransitionTransportTripPayload
  ): Promise<TransportTrip> => {
    const res = await axiosInstance.post<TransportTrip>(`${ENDPOINT}/${id}/transition`, payload)
    return res.data
  },

  cancel: async (id: number, payload?: CancelTransportTripPayload): Promise<TransportTrip> => {
    const res = await axiosInstance.post<TransportTrip>(
      `${ENDPOINT}/${id}/cancel`,
      payload ?? {}
    )
    return res.data
  },

  getStatusHistory: async (id: number): Promise<TransportTripStatusLog[]> => {
    const res = await axiosInstance.get<TransportTripStatusLog[]>(
      `${ENDPOINT}/${id}/status-history`
    )
    return normalizeListResponse(res.data)
  },
} as const
