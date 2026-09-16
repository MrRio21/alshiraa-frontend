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
import { getUserAccountStatusLabel, normalizeUserStatus } from '../utils/userStatus'

type RawUserPayload = User & { is_active?: unknown; status?: unknown }

function normalizeUser(raw: RawUserPayload): User {
  const status = normalizeUserStatus(raw.status, raw.is_active)
  return {
    ...raw,
    status,
    status_label: getUserAccountStatusLabel({ status }),
    roles: normalizeUserRoleList(raw.roles),
    permissions: raw.permissions ?? [],
    client: raw.client ?? null,
    department_id: raw.department_id ?? null,
    department: raw.department ?? null,
    profile_image_url: raw.profile_image_url ?? null,
    representative_coverage_areas: raw.representative_coverage_areas ?? [],
  }
}

function appendFormValue(form: FormData, key: string, value: unknown) {
  if (value === undefined) return
  if (value === null) {
    form.append(key, '')
    return
  }
  if (value instanceof File) {
    form.append(key, value)
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      appendFormValue(form, `${key}[]`, item)
    }
    return
  }
  if (typeof value === 'boolean') {
    form.append(key, value ? '1' : '0')
    return
  }
  form.append(key, String(value))
}

function toFormData(data: Record<string, unknown>, method?: 'PUT'): FormData {
  const form = new FormData()
  if (method) form.append('_method', method)
  for (const [key, value] of Object.entries(data)) {
    if (key === 'profile_image' && !(value instanceof File)) continue
    appendFormValue(form, key, value)
  }
  return form
}

function toJsonBody(data: Record<string, unknown>): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value instanceof File) continue
    body[key] = value
  }
  return body
}

export const usersApi = {
  getAll: async (
    params?: UserListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<User>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<User>>(API_ROUTES.users.list, {
      params,
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    const normalized = normalizePaginatedResponse(res.data)
    return { ...normalized, data: normalized.data.map(normalizeUser) }
  },

  getById: async (id: number): Promise<User> => {
    const res = await axiosInstance.get<User>(API_ROUTES.users.detail(id))
    return normalizeUser(res.data)
  },

  create: async (data: CreateUserInput): Promise<User> => {
    if (data.profile_image instanceof File) {
      const res = await axiosInstance.post<User>(
        API_ROUTES.auth.register,
        toFormData(data as unknown as Record<string, unknown>)
      )
      return normalizeUser(res.data)
    }
    const res = await axiosInstance.post<User>(
      API_ROUTES.auth.register,
      toJsonBody(data as unknown as Record<string, unknown>)
    )
    return normalizeUser(res.data)
  },

  update: async (id: number, data: UpdateUserInput): Promise<User> => {
    if (data.profile_image instanceof File) {
      const res = await axiosInstance.post<User>(
        API_ROUTES.users.detail(id),
        toFormData(data as unknown as Record<string, unknown>, 'PUT')
      )
      return normalizeUser(res.data)
    }
    const res = await axiosInstance.put<User>(
      API_ROUTES.users.detail(id),
      toJsonBody(data as unknown as Record<string, unknown>)
    )
    return normalizeUser(res.data)
  },

  updateStatus: async (id: number, data: UpdateUserStatusInput): Promise<User> => {
    const res = await axiosInstance.put<User>(API_ROUTES.users.status(id), data)
    return normalizeUser(res.data)
  },

  remove: async (id: number): Promise<void> => {
    await axiosInstance.delete(API_ROUTES.users.detail(id), {
      skipGlobalErrorHandler: true,
    })
  },

  getRoles: async (id: number): Promise<RawUserAccessResponse> => {
    const res = await axiosInstance.get<RawUserAccessResponse>(API_ROUTES.users.roles(id))
    return res.data
  },

  /** PUT /users/:id/roles — replaces all assigned roles. Returns roles + effective permissions. */
  syncRoles: async (id: number, data: AssignRolesInput): Promise<RawUserAccessResponse> => {
    const res = await axiosInstance.put<RawUserAccessResponse>(API_ROUTES.users.roles(id), data, {
      skipGlobalErrorHandler: true,
    })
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
