import type { AuthUser } from '@/features/auth/types/auth.type'
import {
  ENTRY_DEPARTMENT_CODE,
  FOLLOW_UP_DEPARTMENT_CODE,
  OPERATION_DEPARTMENT_CODE,
} from '@/features/departments/types/department.type'
import { hasRepresentativeQueuePrivilegedRole } from './representativeQueue'
import { t } from '@/i18n/t'

export const TRANSPORT_READINESS_PERMISSION = 'shipment-transport-readiness.show'

function departmentFields(user: AuthUser | null | undefined) {
  const department = user?.department
  return {
    code: department?.code?.trim().toLowerCase() ?? '',
    nameEn: department?.name_en?.trim().toLowerCase() ?? '',
    nameAr: department?.name_ar?.trim() ?? '',
  }
}

export function isOperationSession(user: AuthUser | null | undefined): boolean {
  const { code, nameEn, nameAr } = departmentFields(user)
  if (!code && !nameEn && !nameAr) return false
  if (code === OPERATION_DEPARTMENT_CODE || code === 'operations') return true
  return (
    nameEn === 'operation' ||
    nameEn === 'operations' ||
    nameEn.includes('operation') ||
    nameAr.includes(t('العمليات')) ||
    nameAr.includes(t('عمليات'))
  )
}

export function isEntrySession(user: AuthUser | null | undefined): boolean {
  const { code, nameEn, nameAr } = departmentFields(user)
  if (!code && !nameEn && !nameAr) return false
  if (code === ENTRY_DEPARTMENT_CODE) return true
  return nameEn === 'entry' || nameEn.includes('entry') || nameAr.includes(t('إدخال')) || nameAr.includes(t('ادخال'))
}

export function isFollowUpSession(user: AuthUser | null | undefined): boolean {
  const { code, nameEn, nameAr } = departmentFields(user)
  if (!code && !nameEn && !nameAr) return false
  if (
    code === FOLLOW_UP_DEPARTMENT_CODE ||
    code === 'follow-up' ||
    code === 'customer_service' ||
    code === 'customer-service' ||
    code === 'cs'
  ) {
    return true
  }
  return (
    nameEn.includes('follow') ||
    nameEn.includes('customer service') ||
    nameAr.includes(t('متابعة')) ||
    nameAr.includes(t('خدمة العملاء'))
  )
}

/** Follow-up officers only — not admin / super-admin / developer. */
export function isFollowUpDepartmentOnlyUser(user: AuthUser | null | undefined): boolean {
  return isFollowUpSession(user) && !hasRepresentativeQueuePrivilegedRole(user)
}

export function followUpHomePath(hasPermission: (permission: string) => boolean): string {
  if (hasPermission('shipments.index')) return '/shipments/my'
  return '/'
}

/** Accounts surfaces stay hidden for follow-up officers even if they hold finance permissions. */
export function canOpenFinanceModule(user: AuthUser | null | undefined): boolean {
  return !isFollowUpDepartmentOnlyUser(user)
}

/**
 * Transport readiness is a follow-up concern.
 * Operations and Entry sessions should not see the column or tab.
 */
export function canViewTransportReadiness(
  user: AuthUser | null | undefined,
  hasPermission: (permission: string) => boolean
): boolean {
  if (!hasPermission(TRANSPORT_READINESS_PERMISSION)) return false
  if (hasRepresentativeQueuePrivilegedRole(user)) return true
  if (isOperationSession(user) || isEntrySession(user)) return false
  return true
}
