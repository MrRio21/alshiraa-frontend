import { axiosInstance } from '@/lib/axios'
import { createCrudService } from '@/lib/genericCrudService'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { BaseEntity, PaginatedResponse } from '@/types/api.type'

export interface ChangeStatusInput {
  status: number
}

/**
 * Transport CRUD service with list params override and dedicated status route.
 * Does not modify the global createCrudService factory.
 */
export function createTransportService<
  T extends BaseEntity,
  TCreate,
  TUpdate,
  TListParams = Record<string, unknown>,
>(endpoint: string) {
  const crud = createCrudService<T, TCreate, TUpdate>(endpoint)

  return {
    getAll: async (params?: TListParams): Promise<PaginatedResponse<T>> => {
      const res = await axiosInstance.get<LaravelPaginatedPayload<T>>(endpoint, { params })
      return normalizePaginatedResponse(res.data)
    },
    getById: crud.getById,
    create: crud.create,
    update: crud.update,
    remove: crud.remove,
    changeStatus: async (id: number, data: ChangeStatusInput): Promise<T> => {
      const res = await axiosInstance.put<T>(`${endpoint}/${id}/status`, data)
      return res.data
    },
  } as const
}

export type TransportService<
  T extends BaseEntity,
  TCreate,
  TUpdate,
  TListParams = Record<string, unknown>,
> = ReturnType<typeof createTransportService<T, TCreate, TUpdate, TListParams>>
