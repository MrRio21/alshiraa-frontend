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
  CreateTransportOrderFromShipmentPayload,
  MarkReadyTransportOrderPayload,
  TransportOrder,
  TransportOrderBillingReadiness,
  TransportOrderCostSummary,
  TransportOrderListParams,
  UpdateTransportOrderPayload,
} from '../types/transportOrder.type'
import type { TransportContainerProgress } from '../types/transportTripContainer.type'

const ENDPOINT = '/transport-orders'

const crud = createCrudService<
  TransportOrder,
  UpdateTransportOrderPayload,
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

  getById: async (id: number): Promise<TransportOrder> => {
    const res = await axiosInstance.get<TransportOrder>(`${ENDPOINT}/${id}`)
    return res.data
  },

  createFromShipment: async (
    payload: CreateTransportOrderFromShipmentPayload
  ): Promise<TransportOrder> => {
    const res = await axiosInstance.post<TransportOrder>('/transport/orders', payload)
    return res.data
  },

  update: crud.update,
  remove: crud.remove,

  markReady: async (id: number, payload?: MarkReadyTransportOrderPayload): Promise<TransportOrder> => {
    const res = await axiosInstance.post<TransportOrder>(`${ENDPOINT}/${id}/mark-ready`, payload ?? {})
    return res.data
  },

  assign: async (id: number, payload: AssignTransportOrderPayload): Promise<TransportOrder> => {
    const res = await axiosInstance.post<TransportOrder>(`${ENDPOINT}/${id}/assign`, payload)
    return res.data
  },

  cancel: async (id: number, payload: CancelTransportOrderPayload): Promise<TransportOrder> => {
    const res = await axiosInstance.post<TransportOrder>(`${ENDPOINT}/${id}/cancel`, payload)
    return res.data
  },

  getCostSummary: async (id: number): Promise<TransportOrderCostSummary> => {
    const res = await axiosInstance.get<TransportOrderCostSummary>(`${ENDPOINT}/${id}/cost-summary`)
    return res.data
  },

  getBillingReadiness: async (id: number): Promise<TransportOrderBillingReadiness> => {
    const res = await axiosInstance.get<TransportOrderBillingReadiness>(
      `${ENDPOINT}/${id}/billing-readiness`
    )
    return res.data
  },

  /** A manager lets the order be invoiced before its empties are complete. */
  overrideEmptyReturns: async (id: number, reason: string): Promise<TransportOrderBillingReadiness> => {
    const res = await axiosInstance.post<TransportOrderBillingReadiness>(
      `${ENDPOINT}/${id}/empty-return-override`,
      { reason }
    )
    return res.data
  },

  revokeEmptyReturnOverride: async (id: number): Promise<TransportOrderBillingReadiness> => {
    const res = await axiosInstance.delete<TransportOrderBillingReadiness>(
      `${ENDPOINT}/${id}/empty-return-override`
    )
    return res.data
  },

  getContainerProgress: async (id: number): Promise<TransportContainerProgress> => {
    const res = await axiosInstance.get<TransportContainerProgress>(
      `${ENDPOINT}/${id}/container-progress`
    )
    return res.data
  },
} as const
