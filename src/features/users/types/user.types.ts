import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Permission } from '@/features/permissions/types/permission.types'

export interface UserRole {
  id: number
  name: string
}

/** Linked client company for portal users — null for employee accounts. */
export interface UserLinkedClient {
  id: number
  client_code: string
  name: string
}

export interface User extends BaseEntity {
  name: string
  email: string
  status: 0 | 1
  status_label: string
  roles: UserRole[] | string[]
  /** Direct permission exceptions — the backend returns full permission objects, not plain names. */
  permissions: Permission[]
  /** Populated for client portal users; null for employees. */
  client?: UserLinkedClient | null
}

/** Filter employees vs client portal users on GET /users. */
export type UserTypeFilter = 'employee' | 'client'

export interface UserListParams extends PaginationParams {
  user_type?: UserTypeFilter
  role?: string
}

/**
 * POST /auth/register — the only backend-supported way to create an internal
 * user. There is no POST /users endpoint.
 */
export interface CreateUserInput {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export interface UpdateUserInput {
  name?: string
  email?: string
  password?: string
  password_confirmation?: string
  status?: 0 | 1
}

export interface UpdateUserStatusInput {
  status: 0 | 1
}

export interface AssignRolesInput {
  roles: string[]
}

export interface AssignPermissionsInput {
  permissions: string[]
}

/**
 * Loosely-typed raw shape of `GET /users/:id/roles` — the backend contract
 * doesn't guarantee exact key names, so `normalizeUserAccess` (see
 * `../utils/normalizeUserAccess`) adapts whatever comes back.
 */
/** A permission entry as returned by the backend — either a full object or (rarely) a bare name. */
type RawPermissionEntry = Permission | string

export interface RawUserAccessResponse {
  roles?: UserRole[] | string[]
  permissions?: RawPermissionEntry[]
  direct_permissions?: RawPermissionEntry[]
  directPermissions?: RawPermissionEntry[]
  effective_permissions?: RawPermissionEntry[]
  effectivePermissions?: RawPermissionEntry[]
  all_permissions?: RawPermissionEntry[]
}

/** Normalized, UI-friendly shape derived from `RawUserAccessResponse`. */
export interface UserAccess {
  roles: UserRole[]
  /** Direct permission exceptions — only populated when the API exposes a direct-only field. */
  directPermissions: Permission[]
  /** Union of role-derived and direct permissions (from `permissions` on the API). */
  effectivePermissions: Permission[]
  /** False when the backend does not return a direct-only permissions field. */
  hasDirectPermissionsField: boolean
}
