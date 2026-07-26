import type { Role } from '@/features/roles/types/role.types'
import type { User } from '@/features/users/types/user.types'
import { normalizeUserRoleList } from '@/features/users/utils/userRoles'

/** True when the paginated employee response includes every employee record. */
export function hasFullEmployeeDataset(
  loadedCount: number,
  totalCount: number | undefined
): boolean {
  if (totalCount == null || totalCount === 0) return loadedCount === 0
  return loadedCount >= totalCount
}

export function countEmployeesWithoutRoles(employees: User[]): number {
  return employees.filter((user) => normalizeUserRoleList(user.roles).length === 0).length
}

/** Maps role name → number of employees assigned that role (multi-role users counted per role). */
export function computeRoleUserCounts(roles: Role[], employees: User[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const role of roles) {
    counts.set(role.name, 0)
  }
  for (const user of employees) {
    for (const role of normalizeUserRoleList(user.roles)) {
      counts.set(role.name, (counts.get(role.name) ?? 0) + 1)
    }
  }
  return counts
}

export function countRolesWithoutUsers(roles: Role[], roleUserCounts: Map<string, number>): number {
  return roles.filter((role) => (roleUserCounts.get(role.name) ?? 0) === 0).length
}
