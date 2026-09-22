import { describe, expect, it } from 'vitest'
import { filterNavItemsByPermission, getModuleNav, isClientsModulePath } from '@/config/moduleNavigation'
import { seedAuthUser } from '@/test/authFixtures'
import { SUPER_ROLES, useAuthStore } from '@/store/authStore'
import { isFollowUpDepartmentOnlyUser } from '@/features/shipments/utils/shipmentDepartmentSession'
import { isRepresentativeDepartmentOnlyUser } from '@/features/shipments/utils/representativeQueue'
import { DASHBOARD_MODULES, filterDashboardModules } from './constants/modules'

function visibleDashboardModuleIds(options?: {
  hideFromFollowUpDepartment?: boolean
  hideFromRepresentativeDepartment?: boolean
}) {
  const { hasAnyPermission, hasRole } = useAuthStore.getState()
  return filterDashboardModules(DASHBOARD_MODULES, {
    hasAnyPermission,
    isSuperRole: hasRole([...SUPER_ROLES]),
    hideFromFollowUpDepartment: options?.hideFromFollowUpDepartment,
    hideFromRepresentativeDepartment: options?.hideFromRepresentativeDepartment,
  }).map((module) => module.id)
}

function visibleNavPaths(
  moduleId: string,
  options?: { hideFromFollowUpDepartment?: boolean; hideMasterDataFromRepresentative?: boolean }
) {
  const { hasPermission, hasAnyPermission, hasRole } = useAuthStore.getState()
  const nav = getModuleNav(moduleId)
  return filterNavItemsByPermission(nav?.items ?? [], hasPermission, hasAnyPermission, {
    hideForSuperRoles: hasRole([...SUPER_ROLES]),
    hideFromFollowUpDepartment: options?.hideFromFollowUpDepartment,
    hideMasterDataFromRepresentative: options?.hideMasterDataFromRepresentative,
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

describe('Finance module visibility for follow-up', () => {
  const followUpOfficer = {
    roles: ['employee'],
    permissions: ['shipments.index', 'shipment-charges.index', 'payment-requests.index'],
    department: {
      id: 4,
      code: 'follow_up',
      name_ar: 'المتابعة',
      name_en: 'Follow-up',
      is_active: true,
    },
  }

  it('hides the Accounts module card and nav from a follow-up officer', () => {
    seedAuthUser(followUpOfficer)
    const hide = isFollowUpDepartmentOnlyUser(useAuthStore.getState().user)
    expect(hide).toBe(true)
    expect(visibleDashboardModuleIds({ hideFromFollowUpDepartment: hide })).not.toContain('finance')
    expect(visibleNavPaths('finance', { hideFromFollowUpDepartment: hide })).toEqual([])
  })

  it('keeps Accounts visible to a privileged role even in the follow-up department', () => {
    seedAuthUser({
      ...followUpOfficer,
      roles: ['admin'],
      permissions: [...followUpOfficer.permissions, 'users.index', 'roles.index'],
    })
    const hide = isFollowUpDepartmentOnlyUser(useAuthStore.getState().user)
    expect(hide).toBe(false)
    expect(visibleDashboardModuleIds({ hideFromFollowUpDepartment: hide })).toContain('finance')
    expect(visibleNavPaths('finance', { hideFromFollowUpDepartment: hide })).toContain('/finance')
  })
})

describe('Master data visibility for representatives', () => {
  const representative = {
    roles: ['employee'],
    permissions: ['shipments.index', 'clients.index', 'ports.index', 'contracts.index'],
    department: {
      id: 6,
      code: 'representative',
      name_ar: 'المندوب',
      name_en: 'Representative',
      is_active: true,
    },
  }

  it('recognizes master-data paths including nested records', () => {
    expect(isClientsModulePath('/clients')).toBe(true)
    expect(isClientsModulePath('/clients/5/edit')).toBe(true)
    expect(isClientsModulePath('/ports')).toBe(true)
    expect(isClientsModulePath('/shipments/representative')).toBe(false)
  })

  it('hides the master-data module card and nav from a representative', () => {
    seedAuthUser(representative)
    const hide = isRepresentativeDepartmentOnlyUser(useAuthStore.getState().user)
    expect(hide).toBe(true)
    expect(visibleDashboardModuleIds({ hideFromRepresentativeDepartment: hide })).not.toContain('clients')
    expect(visibleNavPaths('clients', { hideMasterDataFromRepresentative: hide })).toEqual([])
  })

  it('keeps master data visible to a privileged role even in the representative department', () => {
    seedAuthUser({
      ...representative,
      roles: ['admin'],
      permissions: [...representative.permissions, 'users.index', 'roles.index'],
    })
    const hide = isRepresentativeDepartmentOnlyUser(useAuthStore.getState().user)
    expect(hide).toBe(false)
    expect(visibleDashboardModuleIds({ hideFromRepresentativeDepartment: hide })).toContain('clients')
    expect(visibleNavPaths('clients', { hideMasterDataFromRepresentative: hide })).toContain('/clients')
  })
})
