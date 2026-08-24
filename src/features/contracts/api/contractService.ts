import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ClientContract,
  ContractListParams,
  CreateContractInput,
  UpdateContractInput,
} from '../types/contract.type'

export const contractService = {
  getAll: async (params?: ContractListParams): Promise<PaginatedResponse<ClientContract>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientContract>>('/contracts', {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<ClientContract> => {
    const res = await axiosInstance.get<ClientContract>(`/contracts/${id}`)
    return res.data
  },

  create: async (data: CreateContractInput): Promise<ClientContract> => {
    const res = await axiosInstance.post<ClientContract>('/contracts', data)
    return res.data
  },

  update: async (id: number, data: UpdateContractInput): Promise<ClientContract> => {
    const res = await axiosInstance.put<ClientContract>(`/contracts/${id}`, data)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/contracts/${id}`)
  },
}
