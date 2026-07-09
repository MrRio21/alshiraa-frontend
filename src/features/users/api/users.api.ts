import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse, PaginationParams } from '@/types/api.type'
import type {
  User,
  UpdateUserInput,
  UpdateUserStatusInput,
  AssignRolesInput,
  AssignPermissionsInput,
} from '../types/user.types'
import type { SpatieRole } from '@/features/auth/types/auth.type'

export const usersApi = {
  getAll: async (params?: PaginationParams): Promise<PaginatedResponse<User>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<User>>(API_ROUTES.users.list, {
      params,
    })
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<User> => {
    const res = await axiosInstance.get<User>(API_ROUTES.users.detail(id))
    return res.data
  },

  update: async (id: number, data: UpdateUserInput): Promise<User> => {
    const res = await axiosInstance.patch<User>(API_ROUTES.users.detail(id), data)
    return res.data
  },

  updateStatus: async (id: number, data: UpdateUserStatusInput): Promise<User> => {
    const res = await axiosInstance.patch<User>(API_ROUTES.users.status(id), data)
    return res.data
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.users.detail(id))
  },

  getRoles: async (id: number): Promise<SpatieRole[]> => {
    const res = await axiosInstance.get<SpatieRole[]>(API_ROUTES.users.roles(id))
    return res.data
  },

  syncRoles: async (id: number, data: AssignRolesInput): Promise<User> => {
    const res = await axiosInstance.put<User>(API_ROUTES.users.roles(id), data)
    return res.data
  },

  syncPermissions: async (id: number, data: AssignPermissionsInput): Promise<User> => {
    const res = await axiosInstance.put<User>(API_ROUTES.users.permissions(id), data)
    return res.data
  },
}
