import type { AuthUser } from '@/features/auth/types/auth.type'

/** Roles that see every department surface regardless of their own department. */
export const PRIVILEGED_ROLES = ['developer', 'super-admin', 'admin'] as const

export function hasPrivilegedRole(user: AuthUser | null | undefined): boolean {
  if (!user?.roles?.length) return false
  return user.roles.some((role) => (PRIVILEGED_ROLES as readonly string[]).includes(role))
}
