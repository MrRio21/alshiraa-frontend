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
  it('places yards before master data and accounts after yards', () => {
    const ids = DASHBOARD_MODULES.map((module) => module.id)
    expect(ids.indexOf('yards')).toBeLessThan(ids.indexOf('clients'))
    expect(ids.indexOf('clients')).toBeLessThan(ids.indexOf('finance'))
  })
})

describe('Settings module visibility', () => {
  it('hides the Settings module card from Super Admin', () => {
    seedAuthUser({ roles: ['super-admin'], permissions: [] })
    expect(visibleDashboardModuleIds()).not.toContain('settings')
    expect(visibleDashboardModuleIds()).toContain('admin')
  })

  it('hides the Settings module card from Developer', () => {
    seedAuthUser({ roles: ['developer'], permissions: [] })
    expect(visibleDashboardModuleIds()).not.toContain('settings')
    expect(visibleDashboardModuleIds()).toContain('admin')
  })

  it('hides Settings nav entries from Super Admin and Developer', () => {
    seedAuthUser({ roles: ['super-admin'], permissions: [] })
    expect(visibleNavPaths('admin')).not.toContain('/settings')
    expect(visibleNavPaths('settings')).toEqual([])

    seedAuthUser({ roles: ['developer'], permissions: [] })
    expect(visibleNavPaths('admin')).not.toContain('/settings')
    expect(visibleNavPaths('settings')).toEqual([])
  })

  it('keeps Settings visible to a regular admin with company-settings.show', () => {
    seedAuthUser({
      roles: ['admin'],
      permissions: [
        'users.index',
        'roles.index',
        'permissions.index',
        'departments.index',
        'company-settings.show',
      ],
    })
    expect(visibleDashboardModuleIds()).toContain('settings')
    expect(visibleNavPaths('admin')).toContain('/settings')
    expect(visibleNavPaths('settings')).toEqual(['/settings/company'])
  })
})
