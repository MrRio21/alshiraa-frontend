import type { UserRole } from '../types/user.types'

type RoleBadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

/** Normalize list/detail payloads that may return role objects or plain names. */
export function normalizeUserRoleList(roles: UserRole[] | string[] | undefined): UserRole[] {
  if (!roles) return []
  return roles.map((role, index) =>
    typeof role === 'string' ? { id: index, name: role } : role
  )
}

export function getRoleName(role: UserRole | string): string {
  return typeof role === 'string' ? role : role.name
}

export function getRoleKey(role: UserRole | string, index: number): string {
  const name = getRoleName(role)
  const id = typeof role === 'string' ? index : role.id
  return `${id}-${name}`
}

export function getRoleBadgeVariant(roleName: string): RoleBadgeVariant {
  switch (roleName) {
    case 'developer':
    case 'super-admin':
      return 'info'
    case 'admin':
      return 'navy'
    case 'manager':
      return 'warning'
    case 'viewer':
      return 'neutral'
    case 'client':
      return 'success'
    default:
      return 'navy'
  }
}
