import { useMemo } from 'react'
import { useUsers } from '@/features/users/hooks/useUsers'
import { useRoles } from '@/features/roles/hooks/useRoles'
import { usePermissions } from '@/features/permissions/hooks/usePermissions'
import { useAuthStore } from '@/store/authStore'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import {
  computeRoleUserCounts,
  countEmployeesWithoutRoles,
  countRolesWithoutUsers,
  hasFullEmployeeDataset,
} from '../utils/adminDashboardMetrics'
import type { Role } from '@/features/roles/types/role.types'
import type { User } from '@/features/users/types/user.types'

const EMPLOYEE_TYPE = { user_type: 'employee' as const }
const COUNT_PAGE_SIZE = 1
const ANALYTICS_PAGE_SIZE = 200

export interface AdminDashboardData {
  canListUsers: boolean
  canListRoles: boolean
  canListPermissions: boolean
  canShowRoles: boolean

  employeeTotal: number | null
  activeEmployees: number | null
  inactiveEmployees: number | null
  rolesCount: number | null
  permissionsCount: number | null

  roles: Role[]
  employees: User[]
  hasFullEmployeeList: boolean
  roleUserCounts: Map<string, number> | null

  employeesWithoutRoles: number | null
  rolesWithoutUsers: number | null

  isLoadingKpis: boolean
  isLoadingRolesSummary: boolean
  hasError: boolean
  refetch: () => void
}

export function useAdminDashboard(): AdminDashboardData {
  const hasPermission = useAuthStore((s) => s.hasPermission)

  const canListUsers = hasPermission('users.index')
  const canListRoles = hasPermission('roles.index')
  const canListPermissions = hasPermission('permissions.index')
  const canShowRoles = hasPermission('roles.show')

  const totalQuery = useUsers({ ...EMPLOYEE_TYPE, per_page: COUNT_PAGE_SIZE }, { enabled: canListUsers })
  const activeQuery = useUsers(
    { ...EMPLOYEE_TYPE, status: 'active', per_page: COUNT_PAGE_SIZE },
    { enabled: canListUsers }
  )
  const inactiveQuery = useUsers(
    { ...EMPLOYEE_TYPE, status: 'inactive', per_page: COUNT_PAGE_SIZE },
    { enabled: canListUsers }
  )
  const employeesQuery = useUsers(
    { ...EMPLOYEE_TYPE, per_page: ANALYTICS_PAGE_SIZE },
    { enabled: canListUsers }
  )

  const rolesQuery = useRoles({ per_page: ANALYTICS_PAGE_SIZE }, { enabled: canListRoles })

  const permissionsQuery = usePermissions(undefined, { enabled: canListPermissions })

  const employeeTotal = canListUsers && totalQuery.data ? getTotalCount(totalQuery.data) : null
  const employees = useMemo(
    () => (canListUsers ? getPaginatedItems(employeesQuery.data) : []),
    [canListUsers, employeesQuery.data]
  )
  const hasFullEmployeeList = canListUsers
    ? hasFullEmployeeDataset(employees.length, employeeTotal ?? undefined)
    : false

  const roles = useMemo(
    () => (canListRoles ? getPaginatedItems(rolesQuery.data) : []),
    [canListRoles, rolesQuery.data]
  )

  const roleUserCounts = useMemo(() => {
    if (!canListUsers || !canListRoles || !hasFullEmployeeList) return null
    return computeRoleUserCounts(roles, employees)
  }, [canListUsers, canListRoles, hasFullEmployeeList, roles, employees])

  const permissionsCount = useMemo(() => {
    if (!canListPermissions || !permissionsQuery.data) return null
    return permissionsQuery.data.reduce((sum, group) => sum + group.permissions.length, 0)
  }, [canListPermissions, permissionsQuery.data])

  const employeesWithoutRoles =
    hasFullEmployeeList && canListUsers ? countEmployeesWithoutRoles(employees) : null

  const rolesWithoutUsers =
    roleUserCounts && canListRoles ? countRolesWithoutUsers(roles, roleUserCounts) : null

  const isLoadingKpis =
    (canListUsers &&
      (totalQuery.isLoading || activeQuery.isLoading || inactiveQuery.isLoading)) ||
    (canListRoles && rolesQuery.isLoading) ||
    (canListPermissions && permissionsQuery.isLoading)

  const isLoadingRolesSummary = canListRoles && rolesQuery.isLoading

  const hasError =
    (canListUsers && (totalQuery.isError || activeQuery.isError || inactiveQuery.isError)) ||
    (canListRoles && rolesQuery.isError) ||
    (canListPermissions && permissionsQuery.isError)

  const refetch = () => {
    if (canListUsers) {
      void totalQuery.refetch()
      void activeQuery.refetch()
      void inactiveQuery.refetch()
      void employeesQuery.refetch()
    }
    if (canListRoles) void rolesQuery.refetch()
    if (canListPermissions) void permissionsQuery.refetch()
  }

  return {
    canListUsers,
    canListRoles,
    canListPermissions,
    canShowRoles,
    employeeTotal,
    activeEmployees:
      canListUsers && activeQuery.data ? getTotalCount(activeQuery.data) : null,
    inactiveEmployees:
      canListUsers && inactiveQuery.data ? getTotalCount(inactiveQuery.data) : null,
    rolesCount: canListRoles && rolesQuery.data ? getTotalCount(rolesQuery.data) : null,
    permissionsCount,
    roles,
    employees,
    hasFullEmployeeList,
    roleUserCounts,
    employeesWithoutRoles,
    rolesWithoutUsers,
    isLoadingKpis,
    isLoadingRolesSummary,
    hasError,
    refetch,
  }
}
