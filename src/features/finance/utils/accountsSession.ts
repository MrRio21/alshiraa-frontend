import type { AuthUser } from '@/features/auth/types/auth.type'
import { ACCOUNTS_DEPARTMENT_CODE } from '@/features/departments/types/department.type'
import { hasRepresentativeQueuePrivilegedRole } from '@/features/shipments/utils/representativeQueue'

export function isAccountsSession(user: AuthUser | null | undefined): boolean {
  const department = user?.department
  if (!department) return false
  const code = department.code?.trim().toLowerCase()
  if (code === ACCOUNTS_DEPARTMENT_CODE) return true
  const nameEn = department.name_en?.trim().toLowerCase() ?? ''
  const nameAr = department.name_ar?.trim() ?? ''
  return nameEn === 'accounts' || nameAr.includes('الحسابات')
}

/** Accounts-department employees only — not admin / super-admin / developer. */
export function isAccountsDepartmentOnlyUser(user: AuthUser | null | undefined): boolean {
  return isAccountsSession(user) && !hasRepresentativeQueuePrivilegedRole(user)
}

export function accountsHomePath(hasPermission: (permission: string) => boolean): string {
  if (hasPermission('payment-requests.index')) return '/finance/payment-requests'
  return '/finance'
}
