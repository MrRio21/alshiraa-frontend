import type { UserDepartmentSummary } from '@/features/departments/types/department.type'
import { FOLLOW_UP_DEPARTMENT_CODE } from '@/features/departments/types/department.type'
import { t } from '@/i18n/t'

export const CLIENT_BULK_ASSIGN_FOLLOW_UP_PERMISSION = 'clients.bulk-assign-follow-up'

const CUSTOMER_SERVICE_DEPARTMENT_CODES = new Set([
  FOLLOW_UP_DEPARTMENT_CODE,
  'follow-up',
  'customer_service',
  'customer-service',
  'cs',
])

export function isCustomerServiceDepartment(
  department:
    | Pick<UserDepartmentSummary, 'code' | 'name_ar' | 'name_en'>
    | null
    | undefined
): boolean {
  if (!department) return false
  const code = department.code?.trim().toLowerCase() ?? ''
  if (CUSTOMER_SERVICE_DEPARTMENT_CODES.has(code)) return true
  const nameEn = department.name_en?.trim().toLowerCase() ?? ''
  const nameAr = department.name_ar?.trim() ?? ''
  return (
    nameEn.includes('follow') ||
    nameEn.includes('customer service') ||
    nameAr.includes('متابعة') ||
    nameAr.includes('خدمة العملاء')
  )
}

export function formatClientFollowUpName(client: {
  default_follow_up_user?: { name?: string | null } | null
  default_follow_up_user_id?: number | null
}): string {
  const name = client.default_follow_up_user?.name?.trim()
  if (name) return name
  if (client.default_follow_up_user_id == null || client.default_follow_up_user_id === 0) {
    return t('غير مسند')
  }
  return `#${client.default_follow_up_user_id}`
}

const UPDATED_COUNT_KEYS = ['updated_count', 'updatedCount', 'updated', 'affected', 'count'] as const

export function parseBulkAssignFollowUpUpdatedCount(payload: unknown): number | null {
  if (typeof payload === 'number' && Number.isFinite(payload)) return payload
  if (typeof payload === 'string' && payload.trim() !== '') {
    const n = Number(payload)
    return Number.isFinite(n) ? n : null
  }
  if (!payload || typeof payload !== 'object') return null
  const obj = payload as Record<string, unknown>
  for (const key of UPDATED_COUNT_KEYS) {
    const value = obj[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value.trim() !== '') {
      const n = Number(value)
      if (Number.isFinite(n)) return n
    }
  }
  return null
}

export function toggleSelectedClientId(selected: number[], id: number): number[] {
  return selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]
}

/** Select-all on the current page only — never adds IDs from unseen pages. */
export function mergeVisibleClientSelection(
  selected: number[],
  visibleIds: number[],
  selectVisible: boolean
): number[] {
  const visible = new Set(visibleIds)
  if (selectVisible) {
    const next = new Set(selected)
    for (const id of visibleIds) next.add(id)
    return [...next]
  }
  return selected.filter((id) => !visible.has(id))
}

export function areAllVisibleClientsSelected(selected: number[], visibleIds: number[]): boolean {
  return visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id))
}

export function areSomeVisibleClientsSelected(selected: number[], visibleIds: number[]): boolean {
  return visibleIds.some((id) => selected.includes(id))
}
