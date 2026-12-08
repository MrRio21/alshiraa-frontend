import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  CarrierContract,
  CarrierContractListParams,
  CreateCarrierContractInput,
  UpdateCarrierContractInput,
} from '../types/carrierContract.type'

export const carrierContractService = {
  getAll: async (params?: CarrierContractListParams): Promise<PaginatedResponse<CarrierContract>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<CarrierContract>>('/carrier-contracts', {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<CarrierContract> => {
    const res = await axiosInstance.get<CarrierContract>(`/carrier-contracts/${id}`)
    return res.data
  },

  create: async (data: CreateCarrierContractInput): Promise<CarrierContract> => {
    const res = await axiosInstance.post<CarrierContract>('/carrier-contracts', data)
    return res.data
  },

  update: async (id: number, data: UpdateCarrierContractInput): Promise<CarrierContract> => {
    const res = await axiosInstance.put<CarrierContract>(`/carrier-contracts/${id}`, data)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/carrier-contracts/${id}`)
  },
}
