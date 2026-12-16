import { getLocale } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { normalizeSearchText } from '@/lib/searchText'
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
}

/** Best-effort label for a permission action suffix in the current language; falls back to the raw slug. */
export function getPermissionActionLabel(action: string): string {
  const label = ACTION_LABELS_AR[action]
  return label ? t(label) : action
}

const isEnglish = () => getLocale() === 'en'

/** The action's label in the current language (backend label first). */
export function getPermissionActionDisplay(permission: Permission): string {
  const label = isEnglish() ? permission.action_label_en : permission.action_label_ar
  return label || getPermissionActionLabel(getPermissionAction(permission))
}

/** The group's (resource's) label in the current language, else the raw resource. */
export function getPermissionGroupLabel(group: Pick<PermissionGroup, 'resource' | 'label_ar' | 'label_en'>): string {
  return (isEnglish() ? group.label_en : group.label_ar) || group.resource
}

/** Every word typed must appear in one of the permission's names, in either language. */
function permissionMatches(permission: Permission, group: PermissionGroup, words: string[]): boolean {
  const text = normalizeSearchText([
    permission.name,
    permission.label_ar, permission.label_en,
    permission.action_label_ar, permission.action_label_en,
    group.resource, group.label_ar, group.label_en,
    getPermissionActionDisplay(permission),
  ].filter(Boolean).join(' '))
  return words.every((word) => text.includes(word))
}

/** Groups keeping only the permissions that match the search (Arabic, English or code). */
export function filterPermissionGroups(groups: PermissionGroup[], search: string): PermissionGroup[] {
  const words = normalizeSearchText(search).split(' ').filter(Boolean)
  if (words.length === 0) return groups
  return groups
    .map((group) => ({ ...group, permissions: group.permissions.filter((permission) => permissionMatches(permission, group, words)) }))
    .filter((group) => group.permissions.length > 0)
}

/**
 * Human-readable label for a permission — prefer the backend-provided Arabic
 * label, falling back to the raw permission name (e.g. `shipments.index`).
 * Use this instead of rendering a `Permission` object directly.
 */
export function getPermissionDisplayLabel(permission: Permission): string {
  return isEnglish()
    ? permission.label_en || permission.action_label_en || permission.name
    : permission.label_ar || permission.action_label_ar || permission.name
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
      return raw.flatMap((item) => {
        const group = item as { permissions: unknown; label_ar?: string; label_en?: string }
        return extractFlatPermissions(group.permissions).map((permission) => ({
          ...permission,
          resource_label_ar: permission.resource_label_ar ?? group.label_ar,
          resource_label_en: permission.resource_label_en ?? group.label_en,
        }))
      })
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
      label_ar: perms.find((permission) => permission.resource_label_ar)?.resource_label_ar,
      label_en: perms.find((permission) => permission.resource_label_en)?.resource_label_en,
      permissions: [...perms].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '')),
    }))
    .sort((a, b) => getPermissionGroupLabel(a).localeCompare(getPermissionGroupLabel(b), getLocale()))
}

/** Convenience: raw API payload (any shape) → grouped, UI-ready structure. */
export function normalizeGroupedPermissions(raw: unknown): PermissionGroup[] {
  return groupPermissionsByResource(extractFlatPermissions(raw))
}
