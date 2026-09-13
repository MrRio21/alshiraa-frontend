import type { UserDepartmentSummary } from '../types/department.type'
import { t } from '@/i18n/t'
import { localizedName } from '@/i18n/locale'

export function getDepartmentDisplayName(
  department?: UserDepartmentSummary | null
): string {
  if (!department) return t('غير محدد')
  const name = localizedName({
    name_ar: department.name_ar,
    name_en: department.name_en,
  })
  return name === '—' ? department.code || t('غير محدد') : name
}
