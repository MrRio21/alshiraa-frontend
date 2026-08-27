import { axiosInstance } from '@/lib/axios'
import { normalizeListResponse } from '@/lib/normalizePagination'
import type {
  AttachTransportTripContainersPayload,
  TransportTripContainer,
} from '../types/transportTripContainer.type'

const containersEndpoint = (tripId: number) => `/transport-trips/${tripId}/containers`

export const transportTripContainerService = {
  getAll: async (tripId: number): Promise<TransportTripContainer[]> => {
    const res = await axiosInstance.get(containersEndpoint(tripId))
    return normalizeListResponse<TransportTripContainer>(res.data)
  },

  attach: async (
    tripId: number,
    payload: AttachTransportTripContainersPayload
  ): Promise<TransportTripContainer[]> => {
    const res = await axiosInstance.post(containersEndpoint(tripId), payload)
    const data = res.data as TransportTripContainer[] | TransportTripContainer | null
    if (Array.isArray(data)) return data
    if (data && typeof data === 'object' && 'id' in data) return [data]
    return normalizeListResponse<TransportTripContainer>(res.data)
  },

  detach: async (tripId: number, tripContainerId: number): Promise<void> => {
    await axiosInstance.delete(`${containersEndpoint(tripId)}/${tripContainerId}`)
  },
} as const
