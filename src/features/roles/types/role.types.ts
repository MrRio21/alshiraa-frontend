import type { BaseEntity } from '@/types/api.type'

export interface Permission extends BaseEntity {
  name: string
  guard_name: string
  resource?: string
}

export interface Role extends BaseEntity {
  name: string
  guard_name: string
  permissions: Permission[]
  /** Manager level or above: assigning it needs user-roles.assign-management. */
  is_management?: boolean
}

export interface CreateRoleInput {
  name: string
  guard_name?: string
  permissions: string[]
}

export interface UpdateRoleInput {
  name?: string
  guard_name?: string
  permissions?: string[]
}

/** Role names the backend/project treats as protected "system" roles. */
export const SYSTEM_ROLE_NAMES = [
  'developer',
  'super-admin',
  'admin',
  'manager',
  'viewer',
  'client',
] as const

export function isSystemRole(roleName: string): boolean {
  return (SYSTEM_ROLE_NAMES as readonly string[]).includes(roleName)
}
