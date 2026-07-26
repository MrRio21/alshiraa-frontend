import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type { Permission, CreatePermissionInput, PermissionListParams } from '../types/permission.types'

export const permissionsApi = {
  /**
   * GET /permissions — permissions grouped by resource/module.
   * Raw response shape isn't pinned down by the contract; consume it through
   * `normalizeGroupedPermissions` (see `../utils/permissionGrouping`).
   */
  getAll: async (params?: PermissionListParams): Promise<unknown> => {
    const res = await axiosInstance.get(API_ROUTES.permissions.list, { params })
    return res.data
  },

  /**
   * GET /permissions/all — full permission list for role-assignment UIs.
   * Allowed for users holding `permissions.all`, `roles.store`, or `roles.update`.
   */
  getFullList: async (params?: PermissionListParams): Promise<unknown> => {
    const res = await axiosInstance.get(API_ROUTES.permissions.all, { params })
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
