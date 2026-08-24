import type { AuthUser } from '../types/auth.type'

type RawRole = string | { name?: string | null }
type RawPermission = string | { name?: string | null }

/** Normalize role entries from strings or `{ name }` objects to role name strings. */
export function normalizeRoleNames(roles: unknown): string[] {
  if (!Array.isArray(roles)) return []

  const names: string[] = []
  for (const role of roles as RawRole[]) {
    const name = typeof role === 'string' ? role : role?.name
    if (typeof name === 'string' && name.length > 0) {
      names.push(name)
    }
  }
  return names
}

/** Normalize permission entries to permission name strings. */
export function normalizePermissionNames(permissions: unknown): string[] {
  if (!Array.isArray(permissions)) return []

  const names: string[] = []
  for (const permission of permissions as RawPermission[]) {
    const name = typeof permission === 'string' ? permission : permission?.name
    if (typeof name === 'string' && name.length > 0) {
      names.push(name)
    }
  }
  return [...new Set(names)]
}

/**
 * Single normalized shape for the authenticated user from `/auth/login` user
 * payload or `GET /auth/me`. Stores effective permission names only.
 */
export function normalizeAuthUser(raw: unknown): AuthUser {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>

  const statusRaw = data.status
  const status =
    typeof statusRaw === 'number'
      ? (statusRaw === 1 ? 1 : 0)
      : statusRaw === '1' || statusRaw === true
        ? 1
        : 0

  const departmentRaw = data.department
  const department =
    departmentRaw && typeof departmentRaw === 'object'
      ? {
          id: Number((departmentRaw as { id?: unknown }).id ?? 0),
          code: String((departmentRaw as { code?: unknown }).code ?? ''),
          name_ar: String((departmentRaw as { name_ar?: unknown }).name_ar ?? ''),
          name_en: String((departmentRaw as { name_en?: unknown }).name_en ?? ''),
          is_active: Boolean((departmentRaw as { is_active?: unknown }).is_active),
        }
      : null

  return {
    id: Number(data.id ?? 0),
    name: String(data.name ?? ''),
    email: String(data.email ?? ''),
    status,
    status_label: String(data.status_label ?? ''),
    is_active: typeof data.is_active === 'boolean' ? data.is_active : status === 1,
    roles: normalizeRoleNames(data.roles),
    permissions: normalizePermissionNames(data.permissions),
    department_id:
      data.department_id === null || data.department_id === undefined
        ? null
        : Number(data.department_id),
    department,
    profile_image_url:
      typeof data.profile_image_url === 'string' ? data.profile_image_url : null,
  }
}
