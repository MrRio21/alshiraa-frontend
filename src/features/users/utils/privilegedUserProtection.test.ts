import { describe, expect, it } from 'vitest'
import {
  SELF_PROMOTION_BLOCKED_ROLES,
  USER_PROTECTION_COPY,
  getDeleteUserErrorMessage,
  getRoleSelfAssignmentState,
  getSyncRolesErrorMessage,
  getUserDeleteAvailability,
  hasNewlyAssignedSelfPromotionRoles,
  isSelfPromotionBlockedRole,
  localizeAuthProtectionMessage,
} from './privilegedUserProtection'

describe('delete availability', () => {
  it('blocks a normal user from deleting themselves', () => {
    const result = getUserDeleteAvailability({
      currentUserId: 10,
      targetUserId: 10,
      targetRoles: ['viewer'],
    })
    expect(result.canDelete).toBe(false)
    expect(result.reason).toBe('self')
    expect(result.message).toBe(USER_PROTECTION_COPY.cannotDeleteSelf)
  })

  it('blocks a manager from deleting themselves', () => {
    const result = getUserDeleteAvailability({
      currentUserId: 2,
      targetUserId: 2,
      targetRoles: ['manager'],
    })
    expect(result.canDelete).toBe(false)
    expect(result.reason).toBe('self')
  })

  it('blocks an admin from deleting themselves', () => {
    const result = getUserDeleteAvailability({
      currentUserId: 3,
      targetUserId: 3,
      targetRoles: ['admin'],
    })
    expect(result.canDelete).toBe(false)
    expect(result.reason).toBe('self')
  })

  it('blocks a Super Admin from deleting themselves', () => {
    const result = getUserDeleteAvailability({
      currentUserId: 1,
      targetUserId: 1,
      targetRoles: ['super-admin'],
    })
    expect(result.canDelete).toBe(false)
    expect(result.reason).toBe('self')
    expect(result.message).toBe(USER_PROTECTION_COPY.cannotDeleteSelf)
  })

  it('blocks a Developer from deleting themselves', () => {
    const result = getUserDeleteAvailability({
      currentUserId: 4,
      targetUserId: 4,
      targetRoles: ['developer'],
    })
    expect(result.canDelete).toBe(false)
    expect(result.reason).toBe('self')
  })

  it('blocks deleting a Super Admin target by another privileged user', () => {
    const result = getUserDeleteAvailability({
      currentUserId: 4,
      targetUserId: 1,
      targetRoles: [{ id: 9, name: 'super-admin' }],
    })
    expect(result.canDelete).toBe(false)
    expect(result.reason).toBe('super-admin')
    expect(result.message).toBe(USER_PROTECTION_COPY.cannotDeleteSuperAdmin)
  })

  it('allows an authorized actor to delete a normal user', () => {
    const result = getUserDeleteAvailability({
      currentUserId: 1,
      targetUserId: 20,
      targetRoles: ['viewer', 'manager'],
    })
    expect(result.canDelete).toBe(true)
    expect(result.reason).toBeNull()
    expect(result.message).toBeNull()
  })
})

describe('self role assignment', () => {
  it('does not treat developer as a self-promotion blocked role', () => {
    expect(isSelfPromotionBlockedRole('developer')).toBe(false)
    expect(SELF_PROMOTION_BLOCKED_ROLES).toEqual(['manager', 'admin', 'super-admin'])
  })

  it('prevents a normal user from newly selecting manager, admin, or super-admin', () => {
    for (const role of ['manager', 'admin', 'super-admin'] as const) {
      const state = getRoleSelfAssignmentState(role, ['viewer'], true)
      expect(state.canSelect).toBe(false)
      expect(state.isRetainedPrivileged).toBe(false)
      expect(state.blockedMessage).toBe(USER_PROTECTION_COPY.cannotSelfAssignPrivilegedRole)
    }
  })

  it('keeps an existing manager selected and valid', () => {
    const state = getRoleSelfAssignmentState('manager', ['manager'], true)
    expect(state.canSelect).toBe(true)
    expect(state.isRetainedPrivileged).toBe(true)
    expect(state.blockedMessage).toBeNull()
  })

  it('keeps an existing admin selected and valid', () => {
    const state = getRoleSelfAssignmentState('admin', ['admin'], true)
    expect(state.canSelect).toBe(true)
    expect(state.isRetainedPrivileged).toBe(true)
  })

  it('keeps an existing super-admin selected and valid', () => {
    const state = getRoleSelfAssignmentState('super-admin', ['super-admin'], true)
    expect(state.canSelect).toBe(true)
    expect(state.isRetainedPrivileged).toBe(true)
  })

  it('allows retaining a privileged role while adding a normal role', () => {
    expect(
      hasNewlyAssignedSelfPromotionRoles(['manager', 'viewer'], ['manager'], true)
    ).toBe(false)
    expect(getRoleSelfAssignmentState('viewer', ['manager'], true).canSelect).toBe(true)
    expect(getRoleSelfAssignmentState('manager', ['manager'], true).canSelect).toBe(true)
  })

  it('still allows newly selecting developer on self-edit', () => {
    expect(getRoleSelfAssignmentState('developer', ['viewer'], true).canSelect).toBe(true)
  })
})

describe('other-user role assignment', () => {
  it('lets an authorized actor still select manager, admin, and super-admin', () => {
    for (const role of ['manager', 'admin', 'super-admin'] as const) {
      const state = getRoleSelfAssignmentState(role, ['viewer'], false)
      expect(state.canSelect).toBe(true)
      expect(state.blockedMessage).toBeNull()
    }
    expect(
      hasNewlyAssignedSelfPromotionRoles(
        ['viewer', 'manager', 'admin', 'super-admin'],
        ['viewer'],
        false
      )
    ).toBe(false)
  })
})

describe('API error localization', () => {
  it('maps known Backend keys and never returns the raw key', () => {
    expect(localizeAuthProtectionMessage('auth.cannot_delete_self', 'fallback')).toBe(
      USER_PROTECTION_COPY.cannotDeleteSelf
    )
    expect(localizeAuthProtectionMessage('auth.cannot_delete_super_admin', 'fallback')).toBe(
      USER_PROTECTION_COPY.cannotDeleteSuperAdmin
    )
    expect(localizeAuthProtectionMessage('auth.cannot_delete_self', 'fallback')).not.toContain(
      'auth.'
    )
  })

  it('uses a localized API message when the Backend already translated it', () => {
    expect(localizeAuthProtectionMessage('لا يمكنك حذف حسابك الحالي.', 'fallback')).toBe(
      'لا يمكنك حذف حسابك الحالي.'
    )
  })

  it('handles 403 self-delete and 409 Super Admin delete envelopes', () => {
    expect(
      getDeleteUserErrorMessage({
        isAxiosError: true,
        response: { status: 403, data: { message: 'auth.cannot_delete_self' } },
        message: 'auth.cannot_delete_self',
      })
    ).toBe(USER_PROTECTION_COPY.cannotDeleteSelf)

    expect(
      getDeleteUserErrorMessage({
        isAxiosError: true,
        response: { status: 409, data: { message: 'auth.cannot_delete_super_admin' } },
        message: 'auth.cannot_delete_super_admin',
      })
    ).toBe(USER_PROTECTION_COPY.cannotDeleteSuperAdmin)
  })

  it('handles 403 self-promotion without exposing a raw key', () => {
    const message = getSyncRolesErrorMessage({
      isAxiosError: true,
      response: { status: 403, data: { message: 'auth.cannot_self_assign_role' } },
      message: 'auth.cannot_self_assign_role',
    })
    expect(message).toBe(USER_PROTECTION_COPY.cannotSelfAssignPrivilegedRole)
    expect(message).not.toMatch(/auth\./)
  })
})
