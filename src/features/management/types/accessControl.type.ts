import type { ManagementPagination } from './management.type'

export const ACCESS_WARNING_CODES = [
  'INACTIVE_USER_WITH_ASSIGNMENTS',
  'CLIENT_ROLE_TYPE_MISMATCH',
  'USER_WITHOUT_ROLE',
  'EMPLOYEE_WITHOUT_DEPARTMENT',
  'ROLE_DEPARTMENT_MISMATCH',
  'MULTIPLE_PRIVILEGED_ROLES',
  'DIRECT_PERMISSIONS_PRESENT',
] as const

export type AccessWarningCode = (typeof ACCESS_WARNING_CODES)[number]

export const ACCESS_WARNING_SEVERITIES = ['high', 'medium', 'low', 'info'] as const

export type AccessWarningSeverity = (typeof ACCESS_WARNING_SEVERITIES)[number]

export const ACCESS_USER_STATUSES = ['active', 'inactive'] as const

export type AccessUserStatusFilter = (typeof ACCESS_USER_STATUSES)[number]

export const ACCESS_USER_TYPES = ['employee', 'client'] as const

export type AccessUserType = (typeof ACCESS_USER_TYPES)[number]

export const ACCESS_KNOWN_ROLES = [
  'developer',
  'super-admin',
  'admin',
  'manager',
  'viewer',
  'client',
  'operator',
  'entry',
  'customer-service',
  'representative',
  'accounts',
  'transport',
] as const

export type AccessKnownRole = (typeof ACCESS_KNOWN_ROLES)[number]

export const ACCESS_MANAGEMENT_ROLES = ['manager', 'admin', 'super-admin', 'developer'] as const

export const ACCESS_OPERATIONAL_ROLES = [
  'operator',
  'entry',
  'customer-service',
  'representative',
  'accounts',
  'transport',
] as const

export const ACCESS_SYSTEM_ACCOUNT_ROLES = ['super-admin', 'developer'] as const

export interface AccessDepartment {
  id: number
  code: string | null
  name_ar: string | null
  name_en: string | null
}

export interface AccessRole {
  id: number
  name: string
  privileged: boolean
  system: boolean
}

export interface AccessWarning {
  code: AccessWarningCode | string
  severity: AccessWarningSeverity | string
  metadata: Record<string, unknown>
}

export interface AccessControlOverviewUsers {
  total_active: number
  inactive: number
  employees: number
  client_users: number
  without_roles: number
  employees_without_department: number
  with_direct_permissions: number
  with_multiple_roles: number
}

export interface AccessControlOverviewPrivileged {
  managers: number
  admins: number
  super_admins: number
  developers: number
  users_with_privileged_roles: number
}

export interface AccessControlOverviewWarnings {
  inactive_users_with_assignments: number
  users_with_department_role_mismatch: number
  users_with_access_warnings: number
}

export interface AccessControlOverviewResponse {
  generated_at: string
  users: AccessControlOverviewUsers
  privileged_roles: AccessControlOverviewPrivileged
  warnings: AccessControlOverviewWarnings
}

export interface AccessControlUserListItem {
  id: number
  name: string
  email: string
  status: number
  user_type: AccessUserType | string
  department: AccessDepartment | null
  roles: AccessRole[]
  direct_permission_count: number
  effective_permission_count: number
  privileged: boolean
  is_system_account: boolean
  permission_bypass: boolean
  permission_bypass_source: string | null
  operational_assignment_count: number
  access_warnings: AccessWarning[]
}

export interface AccessControlUsersResponse {
  items: AccessControlUserListItem[]
  pagination: ManagementPagination
}

export interface AccessControlUserListParams {
  search?: string
  status?: AccessUserStatusFilter | string
  user_type?: AccessUserType | string
  department_id?: number
  role?: string
  has_direct_permissions?: boolean
  privileged_only?: boolean
  has_access_warnings?: boolean
  page?: number
  per_page?: number
}

export interface AccessPermissionSource {
  type: 'role' | 'direct' | string
  name?: string
}

export interface AccessPermissionSourceRow {
  permission: string
  sources: AccessPermissionSource[]
}

export interface AccessGroupedPermission {
  id?: number
  name: string
  resource?: string
  action?: string
  label_ar?: string
  label_en?: string
  action_label_ar?: string
  action_label_en?: string
  sources?: AccessPermissionSource[]
}

export interface AccessPermissionGroup {
  resource: string
  label_ar?: string
  label_en?: string
  permissions: AccessGroupedPermission[]
}

export interface AccessDirectAnalysis {
  permission: string
  redundant: boolean
  already_via_roles: string[]
}

export interface AccessCapabilityFlags {
  view: boolean
  create: boolean
  update: boolean
  delete: boolean
  manage: boolean
}

export interface AccessCapabilities {
  derived_from: string
  complete: boolean
  groups: Record<string, AccessCapabilityFlags>
}

export interface AccessAssigneeCapability {
  code: string
  requires_current_assignment: boolean
  stage: string | null
  requires_eligible_department: string | null
  permission_examples: string[]
  note: string
}

export interface AccessPreview {
  is_authoritative_simulation: boolean
  kind?: string
  note?: string
  department_context: { id: number; code: string | null } | null
  assignee_dependent_capabilities: AccessAssigneeCapability[]
}

export interface AccessControlUserIdentity {
  id: number
  name: string
  email: string
  status: number
  user_type: AccessUserType | string
  department: AccessDepartment | null
  is_system_account: boolean
  privileged: boolean
}

export interface AccessControlUserPermissions {
  role_derived: string[]
  direct: string[]
  effective_catalog: string[]
  sources: AccessPermissionSourceRow[]
  groups: AccessPermissionGroup[]
  direct_analysis: AccessDirectAnalysis[]
}

export interface AccessControlUserDetail {
  identity: AccessControlUserIdentity
  roles: AccessRole[]
  permission_bypass: boolean
  permission_bypass_source: string | null
  permission_bypass_sources: string[]
  catalog_permissions_complete: boolean
  permissions: AccessControlUserPermissions
  capabilities: AccessCapabilities
  access_preview: AccessPreview
  operational_assignment_count: number
  access_warnings: AccessWarning[]
}

export interface AccessRoleCompareRole {
  id: number
  name: string
  permission_count: number
}

export interface AccessRoleComparePermission {
  permission: string
  roles: string[]
}

export interface AccessRoleCompareResponse {
  roles: AccessRoleCompareRole[]
  permissions: AccessRoleComparePermission[]
  comparison?: {
    both: string[]
    only: Record<string, string[]>
  }
}

export type AccessReviewTone = 'problem' | 'review' | 'info' | 'none'
