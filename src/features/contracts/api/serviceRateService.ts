import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ContractServiceRate,
  CreateServiceRateInput,
  NestedRateListParams,
  UpdateServiceRateInput,
} from '../types/contract.type'

function base(contractId: number) {
  return `/contracts/${contractId}/service-rates`
}

export const serviceRateService = {
  getAll: async (
    contractId: number,
    params?: NestedRateListParams
  ): Promise<PaginatedResponse<ContractServiceRate>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ContractServiceRate>>(
      base(contractId),
      { params: { status: 'all', ...params } }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (contractId: number, rateId: number): Promise<ContractServiceRate> => {
    const res = await axiosInstance.get<ContractServiceRate>(`${base(contractId)}/${rateId}`)
    return res.data
  },

  create: async (
    contractId: number,
    data: CreateServiceRateInput
  ): Promise<ContractServiceRate> => {
    const res = await axiosInstance.post<ContractServiceRate>(base(contractId), data)
    return res.data
  },

  update: async (
    contractId: number,
    rateId: number,
    data: UpdateServiceRateInput
  ): Promise<ContractServiceRate> => {
    const res = await axiosInstance.put<ContractServiceRate>(
      `${base(contractId)}/${rateId}`,
      data
    )
    return res.data
  },

  remove: async (contractId: number, rateId: number): Promise<void> => {
    await axiosInstance.delete(`${base(contractId)}/${rateId}`)
  },
}
