import { t } from '@/i18n/t'

export type UserAccountStatus = 0 | 1
export type UserStatusFilter = 'all' | 'active' | 'inactive'

type UserStatusSource = {
  status?: unknown
  is_active?: unknown
  status_label?: string | null
}

/** Normalize API status (`0|1`, boolean, `active|inactive`) to the User `status` field. */
export function normalizeUserStatus(status: unknown, isActive?: unknown): UserAccountStatus {
  const raw = status ?? isActive
  if (raw === 1 || raw === '1' || raw === true || raw === 'true' || raw === 'active') return 1
  if (raw === 0 || raw === '0' || raw === false || raw === 'false' || raw === 'inactive') return 0
  return 1
}

export function isUserActive(user: UserStatusSource): boolean {
  return normalizeUserStatus(user.status, user.is_active) === 1
}

export function getUserAccountStatusLabel(user: UserStatusSource): string {
  return isUserActive(user) ? t('نشط') : t('غير نشط')
}

export function userMatchesStatusFilter(user: UserStatusSource, filter: string): boolean {
  if (filter === 'active') return isUserActive(user)
  if (filter === 'inactive') return !isUserActive(user)
  return true
}

export function toUserListStatusParam(filter: string): 'active' | 'inactive' | undefined {
  if (filter === 'active' || filter === 'inactive') return filter
  return undefined
}
