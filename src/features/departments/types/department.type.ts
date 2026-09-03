import type { BaseEntity, PaginationParams } from '@/types/api.type'

/** DepartmentResource — GET/POST /departments */
export interface Department extends BaseEntity {
  code: string
  /** Locale-aware display name returned by the resource. */
  name?: string
  name_ar: string
  name_en: string
  is_active: boolean
}

/** Nested department summary on UserResource (nullable). */
export interface UserDepartmentSummary {
  id: number
  code: string
  name_ar: string
  name_en: string
  is_active: boolean
}

export interface DepartmentListParams extends PaginationParams {
  is_active?: boolean | string
}

export interface CreateDepartmentInput {
  code: string
  name_ar: string
  name_en: string
  is_active?: boolean
}

export type UpdateDepartmentInput = Partial<CreateDepartmentInput>

export interface ChangeDepartmentStatusInput {
  is_active: boolean
}

/** Seeded organizational code used to resolve the Operation assignee picker. Not a database id. */
export const OPERATION_DEPARTMENT_CODE = 'operation'

/** Seeded organizational code used to resolve the Entry assignee picker. Not a database id. */
export const ENTRY_DEPARTMENT_CODE = 'entry'

/** Seeded department code for Operations / العمليات — session field, not a role name. */
export const OPERATION_DEPARTMENT_CODE = 'operation'

/** Seeded department code for Follow-up / خدمة العملاء — session field, not a role name. */
export const FOLLOW_UP_DEPARTMENT_CODE = 'follow_up'

/** Seeded department code for Representative / مندوب — session field, not a role name. */
export const REPRESENTATIVE_DEPARTMENT_CODE = 'representative'

/** Seeded department code for Accounts / الحسابات — session field, not a role name. */
export const ACCOUNTS_DEPARTMENT_CODE = 'accounts'

/** Seeded department code for Transport / النقل — session field, not a role name. */
export const TRANSPORT_DEPARTMENT_CODE = 'transport'
