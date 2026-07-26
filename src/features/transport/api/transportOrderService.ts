import { axiosInstance } from '@/lib/axios'
import { createCrudService } from '@/lib/genericCrudService'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  AssignTransportOrderPayload,
  CancelTransportOrderPayload,
  CreateTransportOrderPayload,
  EvaluateBillingReadinessResponse,
  MarkReadyTransportOrderPayload,
  TransportOrder,
  TransportOrderBillingSummary,
  TransportOrderListParams,
  UpdateTransportOrderPayload,
} from '../types/transportOrder.type'

const ENDPOINT = '/transport-orders'

const crud = createCrudService<
  TransportOrder,
  CreateTransportOrderPayload,
  UpdateTransportOrderPayload
>(ENDPOINT)

export const transportOrderService = {
  getAll: async (
    params?: TransportOrderListParams
  ): Promise<PaginatedResponse<TransportOrder>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<TransportOrder>>(ENDPOINT, {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number, params?: { include_billing_summary?: boolean }): Promise<TransportOrder> => {
    const res = await axiosInstance.get<TransportOrder>(`${ENDPOINT}/${id}`, { params })
    return res.data
  },

  create: crud.create,
  update: crud.update,

  markReady: async (id: number, payload?: MarkReadyTransportOrderPayload): Promise<TransportOrder> => {
    const res = await axiosInstance.post<TransportOrder>(`${ENDPOINT}/${id}/mark-ready`, payload ?? {})
    return res.data
  },

  assignResponsibleUser: async (
    id: number,
    payload: AssignTransportOrderPayload
  ): Promise<TransportOrder> => {
    const res = await axiosInstance.patch<TransportOrder>(`${ENDPOINT}/${id}/assign`, payload)
    return res.data
  },

  cancel: async (id: number, payload: CancelTransportOrderPayload): Promise<TransportOrder> => {
    const res = await axiosInstance.post<TransportOrder>(`${ENDPOINT}/${id}/cancel`, payload)
    return res.data
  },

  getBillingSummary: async (id: number): Promise<TransportOrderBillingSummary> => {
    const res = await axiosInstance.get<TransportOrderBillingSummary>(
      `${ENDPOINT}/${id}/billing-summary`
    )
    return res.data
  },

  evaluateBillingReadiness: async (id: number): Promise<EvaluateBillingReadinessResponse> => {
    const res = await axiosInstance.post<EvaluateBillingReadinessResponse>(
      `${ENDPOINT}/${id}/evaluate-billing-readiness`
    )
    return res.data
  },
} as const
