import { axiosInstance } from '@/lib/axios'
import { createCrudService } from '@/lib/genericCrudService'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CancelTransportRequestPayload,
  ConvertTransportRequestPayload,
  CreateTransportRequestPayload,
  TransportRequest,
  TransportRequestListParams,
  UpdateTransportRequestPayload,
} from '../types/transportRequest.type'
import type { TransportOrder } from '../types/transportOrder.type'

const ENDPOINT = '/transport-requests'

const crud = createCrudService<
  TransportRequest,
  CreateTransportRequestPayload,
  UpdateTransportRequestPayload
>(ENDPOINT)

export const transportRequestService = {
  getAll: async (
    params?: TransportRequestListParams
  ): Promise<PaginatedResponse<TransportRequest>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<TransportRequest>>(ENDPOINT, {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: crud.getById,
  create: crud.create,
  update: crud.update,
  remove: crud.remove,

  accept: async (id: number): Promise<TransportRequest> => {
    const res = await axiosInstance.post<TransportRequest>(`${ENDPOINT}/${id}/accept`, {})
    return res.data
  },

  cancel: async (
    id: number,
    payload?: CancelTransportRequestPayload
  ): Promise<TransportRequest> => {
    const res = await axiosInstance.post<TransportRequest>(
      `${ENDPOINT}/${id}/cancel`,
      payload ?? {}
    )
    return res.data
  },

  convertToOrder: async (
    id: number,
    payload: ConvertTransportRequestPayload
  ): Promise<TransportOrder> => {
    const res = await axiosInstance.post<TransportOrder>(
      `${ENDPOINT}/${id}/convert-to-order`,
      payload
    )
    return res.data
  },
} as const
