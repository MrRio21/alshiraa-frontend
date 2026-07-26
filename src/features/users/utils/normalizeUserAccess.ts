import type { Permission } from '@/features/permissions/types/permission.types'
import type { RawUserAccessResponse, UserAccess } from '../types/user.types'
import { normalizeUserRoleList } from './userRoles'

/**
 * Permission list endpoints return full permission objects. This tolerates both
 * objects and bare name strings so the UI never renders a raw object as text.
 */
function toPermissionObjects(items: (Permission | string)[] | undefined): Permission[] {
  if (!items) return []
  return items.map((item, index) =>
    typeof item === 'string'
      ? { id: index, name: item, guard_name: 'web', created_at: '', updated_at: '' }
      : item
  )
}

/** De-duplicates permission objects by `name`, preserving first occurrence order. */
function dedupePermissionsByName(permissions: Permission[]): Permission[] {
  const seen = new Set<string>()
  return permissions.filter((permission) => {
    if (seen.has(permission.name)) return false
    seen.add(permission.name)
    return true
  })
}

/**
 * Adapts `GET /users/:id/roles` (and sync responses) for the UI.
 *
 * Backend contract: `permissions` is effective (role + direct), not direct-only.
 * Direct preselection uses `direct_permissions` / `directPermissions` only when present.
 */
export function normalizeUserAccess(raw: RawUserAccessResponse | null | undefined): UserAccess {
  if (!raw) {
    return {
      roles: [],
      directPermissions: [],
      effectivePermissions: [],
      hasDirectPermissionsField: false,
    }
  }

  const roles = normalizeUserRoleList(raw.roles)

  const hasDirectPermissionsField =
    raw.direct_permissions !== undefined || raw.directPermissions !== undefined

  const directPermissions = hasDirectPermissionsField
    ? toPermissionObjects(raw.direct_permissions ?? raw.directPermissions)
    : []

  const effectiveSource =
    raw.effective_permissions ??
    raw.effectivePermissions ??
    raw.all_permissions ??
    raw.permissions

  const effectivePermissions = dedupePermissionsByName(toPermissionObjects(effectiveSource))

  return {
    roles,
    directPermissions,
    effectivePermissions,
    hasDirectPermissionsField,
  }
}
