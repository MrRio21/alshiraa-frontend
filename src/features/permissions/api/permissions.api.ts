import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse, PaginationParams } from '@/types/api.type'
import type { Permission, CreatePermissionInput } from '../types/permission.types'

export const permissionsApi = {
  /** GET /permissions — paginated list */
  getAll: async (params?: PaginationParams): Promise<PaginatedResponse<Permission>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Permission>>(
      API_ROUTES.permissions.list,
      { params }
    )
    return normalizePaginatedResponse(res.data)
  },

  /** GET /permissions/all — full unpaginated list (for role assignment dropdowns) */
  getFullList: async (): Promise<Permission[]> => {
    const res = await axiosInstance.get<Permission[]>(API_ROUTES.permissions.all)
    return res.data
  },

  getById: async (id: number): Promise<Permission> => {
    const res = await axiosInstance.get<Permission>(API_ROUTES.permissions.detail(id))
    return res.data
  },

  create: async (data: CreatePermissionInput): Promise<Permission> => {
    const res = await axiosInstance.post<Permission>(API_ROUTES.permissions.list, data)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.permissions.detail(id))
  },
}
