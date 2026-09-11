import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  normalizeListResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CreateShipmentContainerInput,
  ShipmentContainer,
  UpdateShipmentContainerInput,
} from '../types/shipment.type'

function base(shipmentId: number) {
  return `/shipments/${shipmentId}/containers`
}

const CONTAINER_WRITE_TIMEOUT_MS = 60_000

export const shipmentContainerService = {
  getAll: async (
    shipmentId: number,
    params?: { page?: number; per_page?: number; search?: string }
  ): Promise<PaginatedResponse<ShipmentContainer>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ShipmentContainer>>(
      base(shipmentId),
      { params: { per_page: 50, ...params } }
    )
    return normalizePaginatedResponse(res.data)
  },

  /** Flat list helper for selects / legacy consumers */
  list: async (shipmentId: number): Promise<ShipmentContainer[]> => {
    const res = await axiosInstance.get(base(shipmentId), { params: { per_page: 200 } })
    const normalized = normalizePaginatedResponse<ShipmentContainer>(
      res.data as LaravelPaginatedPayload<ShipmentContainer>
    )
    if (normalized.data.length > 0) return normalized.data
    return normalizeListResponse<ShipmentContainer>(res.data)
  },

  getById: async (shipmentId: number, containerId: number): Promise<ShipmentContainer> => {
    const res = await axiosInstance.get<ShipmentContainer>(
      `${base(shipmentId)}/${containerId}`
    )
    return res.data
  },

  create: async (
    shipmentId: number,
    data: CreateShipmentContainerInput
  ): Promise<ShipmentContainer> => {
    const res = await axiosInstance.post<ShipmentContainer>(base(shipmentId), data, {
      skipGlobalErrorHandler: true,
      timeout: CONTAINER_WRITE_TIMEOUT_MS,
    })
    return res.data
  },

  update: async (
    shipmentId: number,
    containerId: number,
    data: UpdateShipmentContainerInput
  ): Promise<ShipmentContainer> => {
    const res = await axiosInstance.put<ShipmentContainer>(
      `${base(shipmentId)}/${containerId}`,
      data,
      { skipGlobalErrorHandler: true, timeout: CONTAINER_WRITE_TIMEOUT_MS }
    )
    return res.data
  },

  remove: async (shipmentId: number, containerId: number): Promise<void> => {
    await axiosInstance.delete(`${base(shipmentId)}/${containerId}`, {
      skipGlobalErrorHandler: true,
      timeout: CONTAINER_WRITE_TIMEOUT_MS,
    })
  },
}
