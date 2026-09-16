import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Permission } from '@/features/permissions/types/permission.types'
import type { UserDepartmentSummary } from '@/features/departments/types/department.type'
import type { RepresentativeCoverageArea } from '@/features/representative-coverage-areas/types/representativeCoverageArea.type'

export interface UserRole {
  id: number
  name: string
}

/** Linked client company for portal users — null for employee accounts. */
export interface UserLinkedClient {
  id: number
  /** Backend UserResource uses `code` (not legacy `client_code`). */
  code: string | null
  name: string
}

export interface User extends BaseEntity {
  name: string
  email: string
  status: 0 | 1
  status_label: string
  /** Present on some V5 payloads; `normalizeUser` maps it onto `status`. */
  is_active?: boolean
  roles: UserRole[] | string[]
  /** Direct permission exceptions — the backend returns full permission objects, not plain names. */
  permissions: Permission[]
  /** Populated for client portal users; null for employees. */
  client?: UserLinkedClient | null
  /** Organizational department FK — null for clients and unassigned existing employees. */
  department_id: number | null
  department: UserDepartmentSummary | null
  /** Public storage URL from UserResource; null when no image is stored. */
  profile_image_url: string | null
  /** UserResource nested coverage; omitted unless `representativeCoverageAreas` is loaded. */
  representative_coverage_areas?: RepresentativeCoverageArea[]
}

/** Filter employees vs client portal users on GET /users. */
export type UserTypeFilter = 'employee' | 'client'

export interface UserListParams extends PaginationParams {
  user_type?: UserTypeFilter
  role?: string
  department_id?: number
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
  user_type?: UserTypeFilter
  /** Optional for employees (e.g. manager / super-admin). Omit for clients. */
  department_id?: number | null
  /** Required when department is Representative. Omit for other departments. */
  representative_coverage_area_ids?: number[]
  profile_image?: File
}

export interface UpdateUserInput {
  name?: string
  email?: string
  password?: string
  password_confirmation?: string
  status?: 0 | 1
  /** Employees only. Omitted = keep current. Null = unassign. Must be an active department when set. */
  department_id?: number | null
  /** Send only when department is Representative. Omitted when leaving that department. */
  representative_coverage_area_ids?: number[]
  profile_image?: File
  remove_profile_image?: boolean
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
