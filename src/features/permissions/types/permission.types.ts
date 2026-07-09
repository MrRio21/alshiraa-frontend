import type { BaseEntity } from '@/types/api.type'

export interface Permission extends BaseEntity {
  name: string
  guard_name: string
}

export interface CreatePermissionInput {
  name: string
  guard_name?: string
}
