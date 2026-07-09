import type { BaseEntity } from '@/types/api.type'

export interface Role extends BaseEntity {
  name: string
  guard_name: string
  permissions: Permission[]
}

export interface Permission extends BaseEntity {
  name: string
  guard_name: string
}

export interface CreateRoleInput {
  name: string
  permissions: string[]
}

export interface UpdateRoleInput {
  name?: string
  permissions?: string[]
}
