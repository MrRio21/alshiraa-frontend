import { describe, expect, it } from 'vitest'
import { seedAuthUser } from '@/test/authFixtures'
import { SUPER_ROLES, useAuthStore } from './authStore'

describe('Super Admin / Developer access regression', () => {
  it('does not change SUPER_ROLES', () => {
    expect(SUPER_ROLES).toEqual(['developer', 'super-admin'])
  })

  it('keeps Super Admin full permission bypass', () => {
    seedAuthUser({ id: 1, roles: ['super-admin'], permissions: [] })
    const { hasPermission, hasAnyPermission, hasAllPermissions } = useAuthStore.getState()

    expect(hasPermission('users.destroy')).toBe(true)
    expect(hasPermission('user-roles.sync-roles')).toBe(true)
    expect(hasPermission('finance.reports')).toBe(true)
    expect(hasPermission('transport.orders.index')).toBe(true)
    expect(hasPermission('yards.manage')).toBe(true)
    expect(hasAnyPermission(['missing.one', 'missing.two'])).toBe(true)
    expect(hasAllPermissions(['missing.one', 'missing.two'])).toBe(true)
  })

  it('keeps Developer full permission bypass', () => {
    seedAuthUser({ id: 2, roles: ['developer'], permissions: [] })
    const { hasPermission, hasAnyPermission, hasAllPermissions } = useAuthStore.getState()

    expect(hasPermission('users.destroy')).toBe(true)
    expect(hasPermission('user-roles.sync-roles')).toBe(true)
    expect(hasPermission('finance.reports')).toBe(true)
    expect(hasPermission('transport.orders.index')).toBe(true)
    expect(hasPermission('yards.manage')).toBe(true)
    expect(hasAnyPermission(['missing.one'])).toBe(true)
    expect(hasAllPermissions(['missing.one', 'missing.two'])).toBe(true)
  })

  it('does not grant admin the Super Role bypass', () => {
    seedAuthUser({ id: 3, roles: ['admin'], permissions: ['users.destroy'] })
    const { hasPermission } = useAuthStore.getState()
    expect(hasPermission('users.destroy')).toBe(true)
    expect(hasPermission('finance.reports')).toBe(false)
  })

  it('keeps developer-only permissions away from super-admin', () => {
    seedAuthUser({ id: 4, roles: ['super-admin'], permissions: [] })
    expect(useAuthStore.getState().hasPermission('users.destroy')).toBe(true)
    expect(useAuthStore.getState().hasPermission('shipment-services.view-deleted')).toBe(false)

    seedAuthUser({ id: 5, roles: ['developer'], permissions: [] })
    expect(useAuthStore.getState().hasPermission('shipment-services.view-deleted')).toBe(true)
  })
})
