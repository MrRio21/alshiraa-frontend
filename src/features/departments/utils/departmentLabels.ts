import type { UserDepartmentSummary } from '../types/department.type'

export function getDepartmentDisplayName(
  department?: UserDepartmentSummary | null
): string {
  if (!department) return 'غير محدد'
  return department.name_ar || department.name_en || department.code || 'غير محدد'
}
