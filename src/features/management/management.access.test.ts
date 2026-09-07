import { describe, expect, it } from 'vitest'
import { filterNavItemsByPermission, getModuleNav } from '@/config/moduleNavigation'
import { DASHBOARD_MODULES, filterDashboardModules } from '@/features/dashboard/constants/modules'
import { seedAuthUser } from '@/test/authFixtures'
import { useAuthStore } from '@/store/authStore'
import {
  MANAGEMENT_ANY_PERMISSION,
  MANAGEMENT_ACCESS_CONTROL_USER_VIEW,
  MANAGEMENT_ACCESS_CONTROL_VIEW,
  MANAGEMENT_AUDIT_VIEW,
  MANAGEMENT_DASHBOARD_VIEW,
  MANAGEMENT_EXCEPTIONS_VIEW,
  MANAGEMENT_WORKLOADS_VIEW,
} from './constants/permissions'
import { MANAGEMENT_PERMISSIONS } from './test/fixtures'

function visibleManagementModule() {
  const { hasAnyPermission, hasRole } = useAuthStore.getState()
  return filterDashboardModules(DASHBOARD_MODULES, {
    hasAnyPermission,
    isSuperRole: hasRole(['developer', 'super-admin']),
  }).some((module) => module.id === 'management')
}

function visibleManagementNav() {
  const { hasPermission, hasAnyPermission } = useAuthStore.getState()
  const nav = getModuleNav('management')
  return filterNavItemsByPermission(nav?.items ?? [], hasPermission, hasAnyPermission)
}

describe('Management authorization', () => {
  it('keeps the dashboard module gated by management permissions', () => {
    const module = DASHBOARD_MODULES.find((item) => item.id === 'management')
    expect(module?.route).toBe('/management')
    expect(module?.requiredAnyPermission).toEqual([...MANAGEMENT_ANY_PERMISSION])
  })

  it('shows Management to a manager with explicit permissions', () => {
    seedAuthUser({ roles: ['manager'], permissions: [...MANAGEMENT_PERMISSIONS] })
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_DASHBOARD_VIEW)).toBe(true)
    expect(visibleManagementModule()).toBe(true)
    expect(visibleManagementNav().map((item) => item.path)).toEqual([
      '/management',
      '/management/exceptions',
      '/management/workloads',
      '/management/audit',
      '/management/access-control',
    ])
  })

  it('shows Management to Super Admin via permission bypass', () => {
    seedAuthUser({ roles: ['super-admin'], permissions: [] })
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_DASHBOARD_VIEW)).toBe(true)
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_EXCEPTIONS_VIEW)).toBe(true)
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_AUDIT_VIEW)).toBe(true)
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_ACCESS_CONTROL_VIEW)).toBe(true)
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_ACCESS_CONTROL_USER_VIEW)).toBe(true)
    expect(visibleManagementModule()).toBe(true)
    expect(visibleManagementNav().some((item) => item.path === '/management/audit')).toBe(true)
    expect(visibleManagementNav().some((item) => item.path === '/management/access-control')).toBe(true)
  })

  it('shows Management to Developer via permission bypass', () => {
    seedAuthUser({ roles: ['developer'], permissions: [] })
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_WORKLOADS_VIEW)).toBe(true)
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_AUDIT_VIEW)).toBe(true)
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_ACCESS_CONTROL_VIEW)).toBe(true)
    expect(visibleManagementModule()).toBe(true)
  })

  it('hides Audit from an admin without the audit permission', () => {
    seedAuthUser({
      roles: ['admin'],
      permissions: ['users.index', 'roles.index', 'management-dashboard.view'],
    })
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_AUDIT_VIEW)).toBe(false)
    expect(visibleManagementNav().map((item) => item.path)).not.toContain('/management/audit')
  })

  it('hides Access Control from an admin without the access-control permission', () => {
    seedAuthUser({
      roles: ['admin'],
      permissions: ['users.index', 'roles.index', 'management-dashboard.view'],
    })
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_ACCESS_CONTROL_VIEW)).toBe(false)
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_ACCESS_CONTROL_USER_VIEW)).toBe(false)
    expect(visibleManagementNav().map((item) => item.path)).not.toContain('/management/access-control')
  })

  it('hides Management from a normal operational employee', () => {
    seedAuthUser({
      roles: ['viewer'],
      permissions: ['shipments.index', 'shipments.show', 'daily-updates.index'],
    })
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_DASHBOARD_VIEW)).toBe(false)
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_AUDIT_VIEW)).toBe(false)
    expect(useAuthStore.getState().hasPermission(MANAGEMENT_ACCESS_CONTROL_VIEW)).toBe(false)
    expect(visibleManagementModule()).toBe(false)
    expect(visibleManagementNav()).toEqual([])
  })
})
