import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse, PaginationParams } from '@/types/api.type'
import type { Role, CreateRoleInput, UpdateRoleInput } from '../types/role.types'

export const rolesApi = {
  getAll: async (params?: PaginationParams): Promise<PaginatedResponse<Role>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Role>>(API_ROUTES.roles.list, {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<Role> => {
    const res = await axiosInstance.get<Role>(API_ROUTES.roles.detail(id))
    return res.data
  },

  create: async (data: CreateRoleInput): Promise<Role> => {
    const res = await axiosInstance.post<Role>(API_ROUTES.roles.list, data)
    return res.data
  },

  update: async (id: number, data: UpdateRoleInput): Promise<Role> => {
    const res = await axiosInstance.put<Role>(API_ROUTES.roles.detail(id), data)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.roles.detail(id))
  },
}
