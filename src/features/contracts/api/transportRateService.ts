import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ContractTransportRate,
  CreateTransportRateInput,
  NestedRateListParams,
  UpdateTransportRateInput,
} from '../types/contract.type'

function base(contractId: number) {
  return `/contracts/${contractId}/transport-rates`
}

export const transportRateService = {
  getAll: async (
    contractId: number,
    params?: NestedRateListParams
  ): Promise<PaginatedResponse<ContractTransportRate>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ContractTransportRate>>(
      base(contractId),
      { params: { status: 'all', ...params } }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (contractId: number, rateId: number): Promise<ContractTransportRate> => {
    const res = await axiosInstance.get<ContractTransportRate>(`${base(contractId)}/${rateId}`)
    return res.data
  },

  create: async (
    contractId: number,
    data: CreateTransportRateInput
  ): Promise<ContractTransportRate> => {
    const res = await axiosInstance.post<ContractTransportRate>(base(contractId), data)
    return res.data
  },

  update: async (
    contractId: number,
    rateId: number,
    data: UpdateTransportRateInput
  ): Promise<ContractTransportRate> => {
    const res = await axiosInstance.put<ContractTransportRate>(
      `${base(contractId)}/${rateId}`,
      data
    )
    return res.data
  },

  remove: async (contractId: number, rateId: number): Promise<void> => {
    await axiosInstance.delete(`${base(contractId)}/${rateId}`)
  },
}
