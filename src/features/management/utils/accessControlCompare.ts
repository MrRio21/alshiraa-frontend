import type { AccessRoleComparePermission } from '../types/accessControl.type'
import {
  getPermissionLabel,
  getPermissionResourceLabel,
  getPermissionSlugParts,
} from './accessControlLabels'

export interface CompareGroup {
  resource: string
  label: string
  permissions: AccessRoleComparePermission[]
}

export function isCompareDifference(row: AccessRoleComparePermission, roleCount: number): boolean {
  return row.roles.length !== roleCount
}

export function filterComparePermissions(
  rows: AccessRoleComparePermission[],
  options: {
    search?: string
    group?: string
    differencesOnly?: boolean
    roleCount: number
  }
): AccessRoleComparePermission[] {
  const search = options.search?.trim().toLowerCase() ?? ''

  return rows.filter((row) => {
    const { resource } = getPermissionSlugParts(row.permission)
    if (options.group && resource !== options.group) return false
    if (options.differencesOnly && !isCompareDifference(row, options.roleCount)) return false
    if (!search) return true
    const label = getPermissionLabel(row.permission).toLowerCase()
    const groupLabel = getPermissionResourceLabel(resource).toLowerCase()
    return (
      row.permission.toLowerCase().includes(search) ||
      label.includes(search) ||
      groupLabel.includes(search)
    )
  })
}

export function groupComparePermissions(rows: AccessRoleComparePermission[]): CompareGroup[] {
  const groups = new Map<string, AccessRoleComparePermission[]>()

  for (const row of rows) {
    const { resource } = getPermissionSlugParts(row.permission)
    const bucket = groups.get(resource)
    if (bucket) bucket.push(row)
    else groups.set(resource, [row])
  }

  return Array.from(groups.entries())
    .map(([resource, permissions]) => ({
      resource,
      label: getPermissionResourceLabel(resource),
      permissions,
    }))
    .sort((left, right) => left.label.localeCompare(right.label, 'ar'))
}

export function compareRoleHasPermission(row: AccessRoleComparePermission, roleName: string): boolean {
  return row.roles.includes(roleName)
}
