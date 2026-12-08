import type { AuthUser } from '@/features/auth/types/auth.type'

export function isClientAuthUser(user: AuthUser | null | undefined): boolean {
  if (!user?.roles?.length) return false
  return user.roles.some((role) => role === 'client')
}
