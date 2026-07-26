import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  User,
  UserListParams,
  CreateUserInput,
  UpdateUserInput,
  UpdateUserStatusInput,
  AssignRolesInput,
  AssignPermissionsInput,
  RawUserAccessResponse,
} from '../types/user.types'
import { normalizeUserRoleList } from '../utils/userRoles'

function normalizeUser(raw: User): User {
  return {
    ...raw,
    roles: normalizeUserRoleList(raw.roles),
    permissions: raw.permissions ?? [],
    client: raw.client ?? null,
  }
}

export const usersApi = {
  getAll: async (params?: UserListParams): Promise<PaginatedResponse<User>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<User>>(API_ROUTES.users.list, {
      params,
    })
    const normalized = normalizePaginatedResponse(res.data)
    return { ...normalized, data: normalized.data.map(normalizeUser) }
  },

  getById: async (id: number): Promise<User> => {
    const res = await axiosInstance.get<User>(API_ROUTES.users.detail(id))
    return normalizeUser(res.data)
  },

  create: async (data: CreateUserInput): Promise<User> => {
    const res = await axiosInstance.post<User>(API_ROUTES.auth.register, data)
    return normalizeUser(res.data)
  },

  update: async (id: number, data: UpdateUserInput): Promise<User> => {
    const res = await axiosInstance.put<User>(API_ROUTES.users.detail(id), data)
    return normalizeUser(res.data)
  },

  updateStatus: async (id: number, data: UpdateUserStatusInput): Promise<User> => {
    const res = await axiosInstance.put<User>(API_ROUTES.users.status(id), data)
    return normalizeUser(res.data)
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.users.detail(id))
  },

  getRoles: async (id: number): Promise<RawUserAccessResponse> => {
    const res = await axiosInstance.get<RawUserAccessResponse>(API_ROUTES.users.roles(id))
    return res.data
  },

  /** PUT /users/:id/roles — replaces all assigned roles. Returns roles + effective permissions. */
  syncRoles: async (id: number, data: AssignRolesInput): Promise<RawUserAccessResponse> => {
    const res = await axiosInstance.put<RawUserAccessResponse>(API_ROUTES.users.roles(id), data)
    return res.data
  },

  /** PUT /users/:id/permissions — replaces direct permissions only. */
  syncPermissions: async (id: number, data: AssignPermissionsInput): Promise<RawUserAccessResponse> => {
    const res = await axiosInstance.put<RawUserAccessResponse>(
      API_ROUTES.users.permissions(id),
      data
    )
    return res.data
  },
}
