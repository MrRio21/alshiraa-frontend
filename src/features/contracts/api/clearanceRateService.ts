import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ContractClearanceRate,
  CreateClearanceRateInput,
  NestedRateListParams,
  UpdateClearanceRateInput,
} from '../types/contract.type'

function base(contractId: number) {
  return `/contracts/${contractId}/clearance-rates`
}

export const clearanceRateService = {
  getAll: async (
    contractId: number,
    params?: NestedRateListParams
  ): Promise<PaginatedResponse<ContractClearanceRate>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ContractClearanceRate>>(
      base(contractId),
      { params: { status: 'all', ...params } }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (contractId: number, rateId: number): Promise<ContractClearanceRate> => {
    const res = await axiosInstance.get<ContractClearanceRate>(`${base(contractId)}/${rateId}`)
    return res.data
  },

  create: async (
    contractId: number,
    data: CreateClearanceRateInput
  ): Promise<ContractClearanceRate> => {
    const res = await axiosInstance.post<ContractClearanceRate>(base(contractId), data)
    return res.data
  },

  update: async (
    contractId: number,
    rateId: number,
    data: UpdateClearanceRateInput
  ): Promise<ContractClearanceRate> => {
    const res = await axiosInstance.put<ContractClearanceRate>(
      `${base(contractId)}/${rateId}`,
      data
    )
    return res.data
  },

  remove: async (contractId: number, rateId: number): Promise<void> => {
    await axiosInstance.delete(`${base(contractId)}/${rateId}`)
  },
}
