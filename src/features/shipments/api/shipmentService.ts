import { axiosInstance } from '@/lib/axios'
import {
  getPaginatedItems,
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import { API_ROUTES } from '@/lib/apiConfig'
import {
  recoverCreatedShipment,
  shouldAttemptCreateRecovery,
} from '../utils/recoverCreatedShipment'
import type {
  CreateShipmentInput,
  MyShipmentListParams,
  MyShipmentsListResponse,
  Shipment,
  ShipmentListParams,
  UpdateShipmentInput,
} from '../types/shipment.type'

/** Shipment writes can exceed the global 15s Axios timeout on a local Laravel stack. */
const SHIPMENT_WRITE_TIMEOUT_MS = 60_000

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

  /**
   * Official Representative Work Queue.
   * Sends `representative_status=pending` or `completed`.
   * Representative-department users are scoped server-side to shipments in
   * their coverage ports, plus shipments assigned directly to them.
   * Supervisors receive the full queue.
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
    params?: MyShipmentListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<MyShipmentsListResponse> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Shipment>>(
      API_ROUTES.shipments.my,
      {
        params: toMyShipmentQuery(params),
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
      }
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
    try {
      const res = await axiosInstance.post<Shipment>('/shipments', data, {
        timeout: SHIPMENT_WRITE_TIMEOUT_MS,
        skipGlobalErrorHandler: true,
      })
      return res.data
    } catch (error) {
      if (!shouldAttemptCreateRecovery(error)) throw error
      const recovered = await recoverCreatedShipment(data.transaction_number, async (search) => {
        const [searched, latest] = await Promise.all([
          shipmentService
            .getAll(
              { search, per_page: 20, sort_by: 'id', sort_dir: 'desc' },
              { skipGlobalErrorHandler: true }
            )
            .catch(() => null),
          shipmentService
            .getAll(
              { per_page: 20, sort_by: 'id', sort_dir: 'desc' },
              { skipGlobalErrorHandler: true }
            )
            .catch(() => null),
        ])
        const byId = new Map<number, Shipment>()
        for (const row of [...getPaginatedItems(searched), ...getPaginatedItems(latest)]) {
          byId.set(row.id, row)
        }
        return [...byId.values()]
      })
      if (recovered) return recovered
      throw error
    }
  },

  update: async (id: number, data: UpdateShipmentInput): Promise<Shipment> => {
    const res = await axiosInstance.put<Shipment>(`/shipments/${id}`, data, {
      skipGlobalErrorHandler: true,
      timeout: SHIPMENT_WRITE_TIMEOUT_MS,
    })
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/shipments/${id}`)
  },
}
