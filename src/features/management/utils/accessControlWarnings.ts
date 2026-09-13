import type { AccessWarning } from '../types/accessControl.type'
import { getAccessWarningLabel, getRoleLabel } from './accessControlLabels'
import { getDateLocale } from '@/i18n/locale'

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number.parseInt(value, 10)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => String(item)).filter(Boolean)
}

function asNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => asNumber(item))
    .filter((item): item is number => item != null && item > 0)
}

export function getWarningAssignmentCount(warning: AccessWarning): number | null {
  return asNumber(warning.metadata.assignment_count) ?? asNumber(warning.metadata.count)
}

export function getWarningSampleShipmentIds(warning: AccessWarning): number[] {
  return asNumberArray(warning.metadata.sample_shipment_ids)
}

export function getWarningDirectCount(warning: AccessWarning): number | null {
  return asNumber(warning.metadata.count)
}

export function getAccessWarningDescription(warning: AccessWarning): string {
  switch (warning.code) {
    case 'INACTIVE_USER_WITH_ASSIGNMENTS': {
      const count = getWarningAssignmentCount(warning)
      if (count != null) {
        return `هذا الموظف غير نشط وما زالت لديه ${count.toLocaleString(getDateLocale())} معاملات مسندة`
      }
      return getAccessWarningLabel(warning.code)
    }
    case 'DIRECT_PERMISSIONS_PRESENT': {
      const count = getWarningDirectCount(warning)
      if (count != null) {
        return `الحساب لديه ${count.toLocaleString(getDateLocale())} صلاحيات مباشرة`
      }
      return getAccessWarningLabel(warning.code)
    }
    case 'MULTIPLE_PRIVILEGED_ROLES': {
      const roles = asStringArray(warning.metadata.roles).map(getRoleLabel)
      const suffix = roles.length ? ` (${roles.join(' + ')})` : ''
      return `يحتاج إلى مراجعة — يحمل أكثر من دور إداري حساس${suffix}`
    }
    case 'ROLE_DEPARTMENT_MISMATCH':
      return getAccessWarningLabel(warning.code)
    case 'CLIENT_ROLE_TYPE_MISMATCH': {
      const roles = asStringArray(warning.metadata.conflicting_roles).map(getRoleLabel)
      if (roles.length) {
        return `${getAccessWarningLabel(warning.code)}: ${roles.join('، ')}`
      }
      return getAccessWarningLabel(warning.code)
    }
    default:
      return getAccessWarningLabel(warning.code)
  }
}

export function getShipmentPath(id: number): string {
  return `/shipments/${id}`
}

export function getUserAccessPath(id: number): string {
  return `/management/access-control/users/${id}`
}

export function getUserAuditPath(id: number): string {
  return `/management/audit?user_id=${id}`
}

export function getAccessControlComparePath(roles?: string[]): string {
  const params = new URLSearchParams({ tab: 'compare' })
  if (roles?.length) params.set('compare_roles', roles.join(','))
  return `/management/access-control?${params.toString()}`
}
