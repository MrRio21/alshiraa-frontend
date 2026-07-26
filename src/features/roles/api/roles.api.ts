import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse, PaginationParams } from '@/types/api.type'
import type { Role, CreateRoleInput, UpdateRoleInput } from '../types/role.types'

/**
 * The backend contract doesn't guarantee `permissions` is always present
 * (a brand-new role may omit it entirely). Normalizing here means the rest
 * of the app can safely assume an array exists and never crashes on render.
 */
function normalizeRole(raw: Role): Role {
  return { ...raw, permissions: raw.permissions ?? [] }
}

export const rolesApi = {
  getAll: async (params?: PaginationParams): Promise<PaginatedResponse<Role>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<Role>>(API_ROUTES.roles.list, {
      params,
    })
    const normalized = normalizePaginatedResponse(res.data)
    return { ...normalized, data: normalized.data.map(normalizeRole) }
  },

  getById: async (id: number): Promise<Role> => {
    const res = await axiosInstance.get<Role>(API_ROUTES.roles.detail(id))
    return normalizeRole(res.data)
  },

  create: async (data: CreateRoleInput): Promise<Role> => {
    const res = await axiosInstance.post<Role>(API_ROUTES.roles.list, data)
    return normalizeRole(res.data)
  },

  update: async (id: number, data: UpdateRoleInput): Promise<Role> => {
    const res = await axiosInstance.put<Role>(API_ROUTES.roles.detail(id), data)
    return normalizeRole(res.data)
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.roles.detail(id))
  },
}
