import type { Permission, PermissionGroup } from '../types/permission.types'

/** `shipments.index` → `shipments`. Falls back to the full name if there's no dot. */
export function getPermissionResource(permission: Permission): string {
  if (permission.resource) return permission.resource
  const name = permission.name ?? ''
  const dotIndex = name.indexOf('.')
  return dotIndex === -1 ? name || 'other' : name.slice(0, dotIndex)
}

/** `shipments.index` → `index`. */
export function getPermissionAction(permission: Permission): string {
  const name = permission.name ?? ''
  const dotIndex = name.indexOf('.')
  return dotIndex === -1 ? name : name.slice(dotIndex + 1)
}

const ACTION_LABELS_AR: Record<string, string> = {
  index: 'عرض القائمة',
  show: 'عرض التفاصيل',
  store: 'إضافة',
  create: 'إضافة',
  update: 'تعديل',
  price: 'تعديل سعر النقل',
  destroy: 'حذف',
  delete: 'حذف',
  'change-status': 'تغيير الحالة',
  all: 'الكل',
  sync: 'مزامنة',
  'sync-roles': 'مزامنة الأدوار',
  'sync-permissions': 'مزامنة الصلاحيات',
  'mark-working': 'بدء العمل',
  'set-expected-departure': 'تحديد موعد المغادرة المتوقع',
  'bulk-assign-follow-up': 'تعيين المتابعة بالجملة',
}

/** Best-effort Arabic label for a permission action suffix; falls back to the raw slug. */
export function getPermissionActionLabel(action: string): string {
  return ACTION_LABELS_AR[action] ?? action
}

/**
 * Human-readable label for a permission — prefer the backend-provided Arabic
 * label, falling back to the raw permission name (e.g. `shipments.index`).
 * Use this instead of rendering a `Permission` object directly.
 */
export function getPermissionDisplayLabel(permission: Permission): string {
  return permission.label_ar || permission.action_label_ar || permission.name
}

/**
 * `GET /permissions` and `GET /permissions/all` are documented as "grouped by
 * resource" but the exact wire shape isn't guaranteed by the contract — it may
 * arrive as a flat array, a Laravel paginator envelope, or an already-grouped
 * `{ resource: Permission[] }` object. This extracts a flat list regardless of
 * shape so the rest of the app only ever deals with `Permission[]`.
 */
export function extractFlatPermissions(raw: unknown): Permission[] {
  if (!raw) return []

  if (Array.isArray(raw)) {
    // Already-grouped array: [{ resource: 'shipments', permissions: [...] }, ...]
    if (raw.every((item) => item && typeof item === 'object' && Array.isArray((item as { permissions?: unknown }).permissions))) {
      return raw.flatMap((item) => extractFlatPermissions((item as { permissions: unknown }).permissions))
    }

    return raw.filter(
      (p): p is Permission => !!p && typeof p === 'object' && typeof (p as Permission).name === 'string'
    )
  }

  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>

    // Paginated/enveloped shape: { data: Permission[] } or { data: { data: Permission[] } }
    if ('data' in obj) {
      return extractFlatPermissions(obj.data)
    }

    // Already grouped by resource: { shipments: Permission[], clients: Permission[] }
    const values = Object.values(obj)
    if (values.every((v) => Array.isArray(v))) {
      return extractFlatPermissions(values.flat())
    }
  }

  return []
}

/** Groups a flat permission list by resource, sorted alphabetically for stable UI. */
export function groupPermissionsByResource(permissions: Permission[]): PermissionGroup[] {
  const map = new Map<string, Permission[]>()

  for (const permission of permissions) {
    const resource = getPermissionResource(permission)
    const bucket = map.get(resource)
    if (bucket) {
      bucket.push(permission)
    } else {
      map.set(resource, [permission])
    }
  }

  return Array.from(map.entries())
    .map(([resource, perms]) => ({
      resource,
      permissions: [...perms].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '')),
    }))
    .sort((a, b) => a.resource.localeCompare(b.resource))
}

/** Convenience: raw API payload (any shape) → grouped, UI-ready structure. */
export function normalizeGroupedPermissions(raw: unknown): PermissionGroup[] {
  return groupPermissionsByResource(extractFlatPermissions(raw))
}
