import { axiosInstance } from '@/lib/axios'
import { createCrudService } from '@/lib/genericCrudService'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { BaseEntity, PaginatedResponse } from '@/types/api.type'

/**
 * Transport master-data CRUD service (list params + standard CRUD).
 * V5: toggle activity via update({ is_active }) — no dedicated status route.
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
  } as const
}

export type TransportService<
  T extends BaseEntity,
  TCreate,
  TUpdate,
  TListParams = Record<string, unknown>,
> = ReturnType<typeof createTransportService<T, TCreate, TUpdate, TListParams>>
