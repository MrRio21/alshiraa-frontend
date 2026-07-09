import type { BaseEntity } from '@/types/api.type'
import type { SpatieRole } from '@/features/auth/types/auth.type'

export interface User extends BaseEntity {
  name: string
  email: string
  status: 0 | 1
  status_label: string
  roles: SpatieRole[]
  permissions: string[]
}

export interface UpdateUserInput {
  name?: string
  email?: string
  password?: string
  password_confirmation?: string
}

export interface UpdateUserStatusInput {
  status: 0 | 1
}

export interface AssignRolesInput {
  roles: string[]
}

export interface AssignPermissionsInput {
  permissions: string[]
}
