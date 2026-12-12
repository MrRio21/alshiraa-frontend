import { describe, expect, it } from 'vitest'
import { filterNavItemsByPermission, getModuleNav } from '@/config/moduleNavigation'
import { seedAuthUser } from '@/test/authFixtures'
import { SUPER_ROLES, useAuthStore } from '@/store/authStore'
import { DASHBOARD_MODULES, filterDashboardModules } from './constants/modules'

function visibleDashboardModuleIds() {
  const { hasAnyPermission, hasRole } = useAuthStore.getState()
  return filterDashboardModules(DASHBOARD_MODULES, {
    hasAnyPermission,
    isSuperRole: hasRole([...SUPER_ROLES]),
  }).map((module) => module.id)
}

function visibleNavPaths(moduleId: string) {
  const { hasPermission, hasAnyPermission, hasRole } = useAuthStore.getState()
  const nav = getModuleNav(moduleId)
  return filterNavItemsByPermission(nav?.items ?? [], hasPermission, hasAnyPermission, {
    hideForSuperRoles: hasRole([...SUPER_ROLES]),
  }).map((item) => item.path)
}

describe('Dashboard module order', () => {
  it('places yards before master data and drops the finance module', () => {
    const ids = DASHBOARD_MODULES.map((module) => module.id)
    expect(ids.indexOf('yards')).toBeLessThan(ids.indexOf('clients'))
    expect(ids).not.toContain('finance')
  })
})

describe('Settings module visibility', () => {
  it('shows company profile and accounting settings under one Settings module with settings.show', () => {
    seedAuthUser({ roles: ['admin'], permissions: ['users.index', 'settings.show'] })
    expect(visibleDashboardModuleIds()).toContain('app-settings')
    expect(visibleDashboardModuleIds()).not.toContain('settings')
    expect(visibleNavPaths('app-settings')).toEqual(['/settings/company', '/settings/accounting'])
    expect(visibleNavPaths('admin')).toContain('/settings')
  })

  it('hides the Settings module without settings.show', () => {
    seedAuthUser({ roles: ['admin'], permissions: ['users.index'] })
    expect(visibleDashboardModuleIds()).not.toContain('app-settings')
    expect(visibleNavPaths('app-settings')).toEqual([])
    expect(visibleNavPaths('admin')).not.toContain('/settings')
  })
})
