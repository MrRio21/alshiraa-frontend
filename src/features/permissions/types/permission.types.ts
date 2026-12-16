import type { BaseEntity } from '@/types/api.type'

export interface Permission extends BaseEntity {
  name: string
  guard_name: string
  /** Present if the backend already annotates the owning module/resource. */
  resource?: string
  /** Present if the backend already annotates the action suffix (e.g. `index`, `store`). */
  action?: string
  /** Backend-provided Arabic display label — prefer this over the raw `name` in the UI. */
  label_ar?: string
  label_en?: string
  action_label_ar?: string
  action_label_en?: string
  /** The label of the permission's resource (its group), from the backend. */
  resource_label_ar?: string
  resource_label_en?: string
}

export interface PermissionGroup {
  resource: string
  label_en?: string
  label_ar?: string
  permissions: Permission[]
}

export interface CreatePermissionInput {
  name: string
  guard_name?: string
}

/** Query params accepted by GET /permissions and GET /permissions/all. */
export interface PermissionListParams {
  guard_name?: string
  resource?: string
  search?: string
}
