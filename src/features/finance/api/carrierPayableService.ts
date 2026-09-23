import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CarrierPayableDetail,
  CarrierPayableListParams,
  CarrierPayableSummary,
  PayCarrierPayablePayload,
} from '../types/carrierPayable.type'

export const carrierPayableService = {
  list: async (
    params?: CarrierPayableListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<CarrierPayableSummary>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<CarrierPayableSummary>>(
      '/carrier-payables',
      { params, skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return normalizePaginatedResponse(res.data)
  },

  show: async (
    carrierId: number,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<CarrierPayableDetail> => {
    const res = await axiosInstance.get<CarrierPayableDetail>(`/carrier-payables/${carrierId}`, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return res.data
  },

  pay: async (
    carrierId: number,
    payload: PayCarrierPayablePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<CarrierPayableDetail> => {
    const res = await axiosInstance.post<CarrierPayableDetail>(
      `/carrier-payables/${carrierId}/pay`,
      payload,
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return res.data
  },
}
