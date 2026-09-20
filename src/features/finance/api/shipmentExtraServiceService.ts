import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CreateShipmentExtraServicePayload,
  ExpenseShipmentExtraServicePayload,
  ShipmentExtraService,
  ShipmentExtraServiceListParams,
  UpdateShipmentExtraServicePayload,
} from '../types/shipmentExtraService.type'

const endpoint = '/shipment-extra-services'

export const shipmentExtraServiceService = {
  list: async (
    params?: ShipmentExtraServiceListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<ShipmentExtraService>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ShipmentExtraService>>(
      endpoint,
      { params, skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return normalizePaginatedResponse(res.data)
  },

  create: async (
    payload: CreateShipmentExtraServicePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ShipmentExtraService> => {
    const res = await axiosInstance.post<ShipmentExtraService>(endpoint, payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  update: async (
    id: number,
    payload: UpdateShipmentExtraServicePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ShipmentExtraService> => {
    const res = await axiosInstance.put<ShipmentExtraService>(`${endpoint}/${id}`, payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  remove: async (id: number, options?: { skipGlobalErrorHandler?: boolean }): Promise<void> => {
    await axiosInstance.delete(`${endpoint}/${id}`, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
  },

  expense: async (
    id: number,
    payload: ExpenseShipmentExtraServicePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ShipmentExtraService> => {
    const res = await axiosInstance.post<ShipmentExtraService>(
      `${endpoint}/${id}/expense`,
      payload,
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },
}
