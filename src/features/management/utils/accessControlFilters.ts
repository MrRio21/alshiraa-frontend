import type { AccessControlUserListParams } from '../types/accessControl.type'

export interface AccessControlFilterState {
  search: string
  status: string
  role: string
  department_id: string
  user_type: string
  has_direct_permissions: string
  privileged_only: string
  has_access_warnings: string
  tab: string
  compare_roles: string
  page: number
}

export const EMPTY_ACCESS_CONTROL_FILTERS: AccessControlFilterState = {
  search: '',
  status: '',
  role: '',
  department_id: '',
  user_type: '',
  has_direct_permissions: '',
  privileged_only: '',
  has_access_warnings: '',
  tab: '',
  compare_roles: '',
  page: 1,
}

function optionalPositiveInt(value: string | null): string {
  if (!value) return ''
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? String(parsed) : ''
}

function optionalTriState(value: string | null): string {
  if (value === '1' || value === 'true') return '1'
  if (value === '0' || value === 'false') return '0'
  return ''
}

function optionalFlag(value: string | null): string {
  return value === '1' || value === 'true' ? '1' : ''
}

export function accessControlFiltersFromSearchParams(
  params: URLSearchParams
): AccessControlFilterState {
  const status = params.get('status') ?? ''
  const userType = params.get('user_type') ?? ''
  const tab = params.get('tab') ?? ''

  return {
    search: params.get('search') ?? '',
    status: status === 'active' || status === 'inactive' ? status : '',
    role: params.get('role') ?? '',
    department_id: optionalPositiveInt(params.get('department_id')),
    user_type: userType === 'employee' || userType === 'client' ? userType : '',
    has_direct_permissions: optionalTriState(params.get('has_direct_permissions')),
    privileged_only: optionalFlag(params.get('privileged_only')),
    has_access_warnings: optionalFlag(params.get('has_access_warnings')),
    tab: tab === 'compare' ? 'compare' : '',
    compare_roles: params.get('compare_roles') ?? '',
    page: Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1),
  }
}

export function accessControlFiltersToSearchParams(
  filters: AccessControlFilterState
): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.search.trim()) params.set('search', filters.search.trim())
  if (filters.status) params.set('status', filters.status)
  if (filters.role) params.set('role', filters.role)
  if (filters.department_id) params.set('department_id', filters.department_id)
  if (filters.user_type) params.set('user_type', filters.user_type)
  if (filters.has_direct_permissions) {
    params.set('has_direct_permissions', filters.has_direct_permissions)
  }
  if (filters.privileged_only) params.set('privileged_only', filters.privileged_only)
  if (filters.has_access_warnings) params.set('has_access_warnings', filters.has_access_warnings)
  if (filters.tab === 'compare') params.set('tab', 'compare')
  if (filters.compare_roles.trim()) params.set('compare_roles', filters.compare_roles.trim())
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

export function accessControlFiltersToApiParams(
  filters: AccessControlFilterState,
  perPage = 25
): AccessControlUserListParams {
  const params: AccessControlUserListParams = {
    page: filters.page,
    per_page: perPage,
  }

  if (filters.search.trim()) params.search = filters.search.trim()
  if (filters.status) params.status = filters.status
  if (filters.role) params.role = filters.role
  if (filters.user_type) params.user_type = filters.user_type

  const departmentId = Number.parseInt(filters.department_id, 10)
  if (Number.isFinite(departmentId) && departmentId > 0) params.department_id = departmentId

  if (filters.has_direct_permissions === '1') params.has_direct_permissions = true
  if (filters.has_direct_permissions === '0') params.has_direct_permissions = false
  if (filters.privileged_only === '1') params.privileged_only = true
  if (filters.has_access_warnings === '1') params.has_access_warnings = true

  return params
}

export function hasAdvancedAccessFilters(filters: AccessControlFilterState): boolean {
  return Boolean(
    filters.user_type ||
      filters.has_direct_permissions ||
      filters.privileged_only ||
      filters.has_access_warnings
  )
}

export function countActiveAccessFilters(filters: AccessControlFilterState): number {
  return [
    filters.search,
    filters.status,
    filters.role,
    filters.department_id,
    filters.user_type,
    filters.has_direct_permissions,
    filters.privileged_only,
    filters.has_access_warnings,
  ].filter((value) => Boolean(value && String(value).trim())).length
}

export function parseCompareRoles(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 5)
}

export function serializeCompareRoles(roles: string[]): string {
  return [...new Set(roles.map((role) => role.trim()).filter(Boolean))].slice(0, 5).join(',')
}
