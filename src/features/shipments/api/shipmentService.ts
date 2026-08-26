import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import { API_ROUTES } from '@/lib/apiConfig'
import type {
  CreateShipmentInput,
  MyShipmentListParams,
  MyShipmentsListResponse,
  Shipment,
  ShipmentListParams,
  UpdateShipmentInput,
} from '../types/shipment.type'

function toMyShipmentQuery(params?: MyShipmentListParams): MyShipmentListParams {
  const query: MyShipmentListParams = {}
  if (params?.bucket) query.bucket = params.bucket
  if (params?.search) query.search = params.search
  if (params?.current_stage) query.current_stage = params.current_stage
  if (params?.shipment_mode) query.shipment_mode = params.shipment_mode
  if (params?.page != null) query.page = params.page
  if (params?.per_page != null) query.per_page = params.per_page
  if (params?.sort_by) query.sort_by = params.sort_by
  if (params?.sort_dir) query.sort_dir = params.sort_dir
  return query
}

function extractMyShipmentExtras(raw: unknown): Pick<MyShipmentsListResponse, 'bucket' | 'counts'> {
  if (!raw || typeof raw !== 'object') return {}
  const record = raw as Record<string, unknown>
  const nested =
    record.data && typeof record.data === 'object' && !Array.isArray(record.data)
      ? (record.data as Record<string, unknown>)
      : record
  const bucketRaw = nested.bucket
  const countsRaw = nested.counts ?? nested.bucket_counts
  const bucket =
    bucketRaw === 'active' || bucketRaw === 'transport' || bucketRaw === 'completed'
      ? bucketRaw
      : typeof bucketRaw === 'string'
        ? bucketRaw
        : undefined
  const counts =
    countsRaw && typeof countsRaw === 'object' && !Array.isArray(countsRaw)
      ? (countsRaw as MyShipmentsListResponse['counts'])
      : undefined
  return { bucket, counts }
}

export const shipmentService = {
  getAll: async (params?: ShipmentListParams): Promise<PaginatedResponse<Shipment>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Shipment>>('/shipments', {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  /**
   * Official Representative Work Queue.
   * Sends `representative_status=pending` or `completed`. Does not add extra filters.
   */
  getRepresentativeQueue: async (
    params?: ShipmentListParams
  ): Promise<PaginatedResponse<Shipment>> => {
    const query: ShipmentListParams = {
      representative_status: params?.representative_status === 'completed' ? 'completed' : 'pending',
    }
    if (params?.page != null) query.page = params.page
    if (params?.per_page != null) query.per_page = params.per_page
    if (params?.search) query.search = params.search
    if (params?.sort_by) query.sort_by = params.sort_by
    if (params?.sort_dir) query.sort_dir = params.sort_dir
    const res = await axiosInstance.get<LaravelPaginatedPayload<Shipment>>('/shipments', {
      params: query,
      skipGlobalErrorHandler: true,
    })
    return normalizePaginatedResponse(res.data)
  },

  getMyShipments: async (
    params?: MyShipmentListParams
  ): Promise<MyShipmentsListResponse> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Shipment>>(
      API_ROUTES.shipments.my,
      { params: toMyShipmentQuery(params) }
    )
    return {
      ...normalizePaginatedResponse(res.data),
      ...extractMyShipmentExtras(res.data),
    }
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

  create: async (data: CreateShipmentInput): Promise<Shipment> => {
    const res = await axiosInstance.post<Shipment>('/shipments', data)
    return res.data
  },

  update: async (id: number, data: UpdateShipmentInput): Promise<Shipment> => {
    const res = await axiosInstance.put<Shipment>(`/shipments/${id}`, data, {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/shipments/${id}`)
  },
}
