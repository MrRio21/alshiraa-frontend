import { getErrorMessage } from '@/lib/axios'
import type { UserRole } from '../types/user.types'
import { t } from '@/i18n/t'

/**
 * Roles that Backend forbids newly assigning to the current user's own account.
 * Matches the Backend set-difference check. `developer` is intentionally omitted.
 */
export const SELF_PROMOTION_BLOCKED_ROLES = ['manager', 'admin', 'super-admin'] as const

export const SUPER_ADMIN_ROLE = 'super-admin'

export const USER_PROTECTION_COPY = {
  cannotDeleteSelf: 'لا يمكنك حذف حسابك الحالي.',
  cannotDeleteSuperAdmin: 'لا يمكن حذف حساب يحمل دور Super Admin.',
  cannotSelfAssignPrivilegedRole: 'لا يمكنك منح هذا الدور لحسابك الحالي.',
} as const

const AUTH_ERROR_KEY_MESSAGES: Record<string, string> = {
  'auth.cannot_delete_self': USER_PROTECTION_COPY.cannotDeleteSelf,
  'auth.cannot_delete_super_admin': USER_PROTECTION_COPY.cannotDeleteSuperAdmin,
}

export type RoleNameInput = string | UserRole
export type UserDeleteBlockReason = 'self' | 'super-admin'

export type UserDeleteAvailability = {
  canDelete: boolean
  reason: UserDeleteBlockReason | null
  message: string | null
}

export type RoleSelfAssignmentState = {
  /** False only when this would be a new self-assignment of a blocked privileged role. */
  canSelect: boolean
  /** True when a blocked privileged role is already owned and must remain a valid selection. */
  isRetainedPrivileged: boolean
  blockedMessage: string | null
}

export function getRoleNames(roles: RoleNameInput[] | string[] | undefined): string[] {
  if (!roles) return []
  return roles.map((role) => (typeof role === 'string' ? role : role.name))
}

export function userHasRole(roles: RoleNameInput[] | string[] | undefined, roleName: string): boolean {
  return getRoleNames(roles).includes(roleName)
}

export function isSelfUser(currentUserId: number | null | undefined, targetUserId: number): boolean {
  return currentUserId != null && currentUserId === targetUserId
}

export function isSuperAdminRoleHolder(roles: RoleNameInput[] | string[] | undefined): boolean {
  return userHasRole(roles, SUPER_ADMIN_ROLE)
}

export function isSelfPromotionBlockedRole(roleName: string): boolean {
  return (SELF_PROMOTION_BLOCKED_ROLES as readonly string[]).includes(roleName)
}

/**
 * UX-only delete gate. Backend remains the source of truth at submit time.
 * Self-delete is checked first so a Super Admin viewing their own row sees the self message.
 */
export function getUserDeleteAvailability(input: {
  currentUserId: number | null | undefined
  targetUserId: number
  targetRoles: RoleNameInput[] | string[] | undefined
}): UserDeleteAvailability {
  if (isSelfUser(input.currentUserId, input.targetUserId)) {
    return {
      canDelete: false,
      reason: 'self',
      message: USER_PROTECTION_COPY.cannotDeleteSelf,
    }
  }

  if (isSuperAdminRoleHolder(input.targetRoles)) {
    return {
      canDelete: false,
      reason: 'super-admin',
      message: USER_PROTECTION_COPY.cannotDeleteSuperAdmin,
    }
  }

  return { canDelete: true, reason: null, message: null }
}

/**
 * Backend set-difference: a privileged role is blocked on self-edit only when it is
 * not already in the target's existing assignment.
 */
export function getRoleSelfAssignmentState(
  roleName: string,
  existingOwnedRoles: string[],
  isEditingSelf: boolean
): RoleSelfAssignmentState {
  const alreadyOwned = existingOwnedRoles.includes(roleName)
  const isBlockedPrivileged = isSelfPromotionBlockedRole(roleName)

  if (!isEditingSelf || !isBlockedPrivileged) {
    return { canSelect: true, isRetainedPrivileged: false, blockedMessage: null }
  }

  if (alreadyOwned) {
    return { canSelect: true, isRetainedPrivileged: true, blockedMessage: null }
  }

  return {
    canSelect: false,
    isRetainedPrivileged: false,
    blockedMessage: USER_PROTECTION_COPY.cannotSelfAssignPrivilegedRole,
  }
}

export function hasNewlyAssignedSelfPromotionRoles(
  selectedRoles: string[],
  existingOwnedRoles: string[],
  isEditingSelf: boolean
): boolean {
  if (!isEditingSelf) return false
  return selectedRoles.some(
    (roleName) => !existingOwnedRoles.includes(roleName) && isSelfPromotionBlockedRole(roleName)
  )
}

function looksLikeErrorKey(message: string): boolean {
  return /^[a-z][a-z0-9_-]*(\.[a-z0-9_-]+)+$/i.test(message.trim())
}

/** Map Backend error keys to Arabic. Never surface raw keys such as `auth.cannot_delete_self`. */
export function localizeAuthProtectionMessage(message: string | undefined | null, fallback: string): string {
  if (!message) return fallback

  const trimmed = message.trim()
  if (AUTH_ERROR_KEY_MESSAGES[trimmed]) return AUTH_ERROR_KEY_MESSAGES[trimmed]

  if (!looksLikeErrorKey(trimmed)) return trimmed

  if (trimmed.includes('cannot_delete_self')) return USER_PROTECTION_COPY.cannotDeleteSelf
  if (trimmed.includes('cannot_delete_super_admin')) {
    return USER_PROTECTION_COPY.cannotDeleteSuperAdmin
  }
  if (
    trimmed.includes('self') &&
    (trimmed.includes('assign') || trimmed.includes('promot') || trimmed.includes('role'))
  ) {
    return USER_PROTECTION_COPY.cannotSelfAssignPrivilegedRole
  }

  return fallback
}

export function getDeleteUserErrorMessage(error: unknown): string {
  const apiMessage = getErrorMessage(error, '')
  const fallback =
    isHttpStatus(error, 409)
      ? USER_PROTECTION_COPY.cannotDeleteSuperAdmin
      : isHttpStatus(error, 403)
        ? USER_PROTECTION_COPY.cannotDeleteSelf
        : t('فشل حذف المستخدم')
  return localizeAuthProtectionMessage(apiMessage, fallback)
}

export function getSyncRolesErrorMessage(error: unknown): string {
  const apiMessage = getErrorMessage(error, '')
  const fallback = isHttpStatus(error, 403)
    ? USER_PROTECTION_COPY.cannotSelfAssignPrivilegedRole
    : t('فشل تحديث الأدوار')
  return localizeAuthProtectionMessage(apiMessage, fallback)
}

function isHttpStatus(error: unknown, status: number): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { status?: number } }).response?.status === 'number' &&
    (error as { response: { status: number } }).response.status === status
  )
}
