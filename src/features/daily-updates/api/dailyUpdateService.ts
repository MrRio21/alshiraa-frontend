import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CreateDailyUpdatePayload,
  DailyUpdateDashboardItem,
  DailyUpdateListParams,
  DailyUpdateSharePayload,
  DailyUpdateShareResponse,
  ShipmentDailyUpdate,
  UpdateDailyUpdatePayload,
} from '../types/dailyUpdate.type'

function stripEmptyParams(
  params?: DailyUpdateListParams
): Record<string, string | number | boolean> | undefined {
  if (!params) return undefined
  const out: Record<string, string | number | boolean> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    out[key] = value as string | number | boolean
  }
  return Object.keys(out).length > 0 ? out : undefined
}

export const dailyUpdateService = {
  list: async (
    params?: DailyUpdateListParams
  ): Promise<PaginatedResponse<DailyUpdateDashboardItem>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<DailyUpdateDashboardItem>>(
      '/daily-updates',
      { params: stripEmptyParams(params) }
    )
    return normalizePaginatedResponse(res.data)
  },

  history: async (
    shipmentId: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ShipmentDailyUpdate[]> => {
    const res = await axiosInstance.get<ShipmentDailyUpdate[]>(
      `/shipments/${shipmentId}/daily-updates`,
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    const raw = res.data
    return Array.isArray(raw) ? raw : []
  },

  show: async (id: number): Promise<ShipmentDailyUpdate> => {
    const res = await axiosInstance.get<ShipmentDailyUpdate>(`/daily-updates/${id}`)
    return res.data
  },

  create: async (
    shipmentId: number,
    data: CreateDailyUpdatePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ShipmentDailyUpdate> => {
    const res = await axiosInstance.post<ShipmentDailyUpdate>(
      `/shipments/${shipmentId}/daily-updates`,
      data,
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },

  update: async (
    id: number,
    data: UpdateDailyUpdatePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ShipmentDailyUpdate> => {
    const res = await axiosInstance.put<ShipmentDailyUpdate>(`/daily-updates/${id}`, data, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  share: async (
    id: number,
    data: DailyUpdateSharePayload
  ): Promise<DailyUpdateShareResponse> => {
    const res = await axiosInstance.post<DailyUpdateShareResponse>(
      `/daily-updates/${id}/share`,
      data
    )
    return res.data
  },

  export: async (params?: DailyUpdateListParams): Promise<Blob> => {
    const res = await axiosInstance.get<Blob>('/daily-updates/export', {
      params: stripEmptyParams(params),
      responseType: 'blob',
      headers: { Accept: 'text/csv' },
    })
    return res.data
  },
}
