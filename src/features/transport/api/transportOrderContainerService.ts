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
  UpdateTransportOrderContainerPlanningPayload,
  UpdateTransportOrderContainerPricePayload,
} from '../types/transportOrder.type'
import type {
  CreateTransportContainerMovementPayload,
  TransportTrip,
} from '../types/transportTrip.type'

const containersEndpoint = (orderId: number) => `/transport-orders/${orderId}/containers`

const containerEndpoint = (orderId: number, containerId: number) =>
  `${containersEndpoint(orderId)}/${containerId}`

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

  updatePlanning: async (
    orderId: number,
    containerId: number,
    payload: UpdateTransportOrderContainerPlanningPayload
  ): Promise<TransportOrderContainer> => {
    const res = await axiosInstance.patch<TransportOrderContainer>(
      containerEndpoint(orderId, containerId),
      payload
    )
    return res.data
  },

  updatePrice: async (
    orderId: number,
    containerId: number,
    payload: UpdateTransportOrderContainerPricePayload
  ): Promise<TransportOrderContainer> => {
    const res = await axiosInstance.patch<TransportOrderContainer>(
      `${containerEndpoint(orderId, containerId)}/price`,
      payload
    )
    return res.data
  },

  detach: async (orderId: number, containerId: number): Promise<void> => {
    await axiosInstance.delete(containerEndpoint(orderId, containerId))
  },

  getMovements: async (orderId: number, containerId: number): Promise<TransportTrip[]> => {
    const res = await axiosInstance.get<TransportTrip[] | LaravelPaginatedPayload<TransportTrip>>(
      `${containerEndpoint(orderId, containerId)}/movements`
    )
    return normalizeListResponse(res.data)
  },

  createMovement: async (
    orderId: number,
    containerId: number,
    payload: CreateTransportContainerMovementPayload
  ): Promise<TransportTrip> => {
    const res = await axiosInstance.post<TransportTrip>(
      `${containerEndpoint(orderId, containerId)}/movements`,
      payload
    )
    return res.data
  },
} as const
