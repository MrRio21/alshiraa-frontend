import type { AuthUser } from '@/features/auth/types/auth.type'
import { TRANSPORT_DEPARTMENT_CODE } from '@/features/departments/types/department.type'
import { hasRepresentativeQueuePrivilegedRole } from '@/features/shipments/utils/representativeQueue'
import { t } from '@/i18n/t'

export function isTransportSession(user: AuthUser | null | undefined): boolean {
  const department = user?.department
  if (!department) return false
  const code = department.code?.trim().toLowerCase()
  if (code === TRANSPORT_DEPARTMENT_CODE) return true
  const nameEn = department.name_en?.trim().toLowerCase() ?? ''
  const nameAr = department.name_ar?.trim() ?? ''
  return (
    nameEn === 'transport' ||
    nameEn === 'transportation' ||
    nameEn.startsWith('transport ') ||
    nameAr.includes(t('النقل'))
  )
}

/** Transport-department employees only — not admin / super-admin / developer. */
export function isTransportDepartmentOnlyUser(user: AuthUser | null | undefined): boolean {
  return isTransportSession(user) && !hasRepresentativeQueuePrivilegedRole(user)
}

export function transportHomePath(hasPermission: (permission: string) => boolean): string {
  if (hasPermission('transport-work-queue.index')) return '/transport/work-queue'
  if (hasPermission('transport-orders.index')) return '/transport/orders'
  if (hasPermission('transport-trips.index')) return '/transport/trips'
  return '/transport'
}

export function workQueueShipmentPath(
  shipmentId?: number | null,
  search?: string | null
): string {
  const params = new URLSearchParams()
  if (shipmentId && shipmentId > 0) params.set('shipment_id', String(shipmentId))
  if (search?.trim()) params.set('search', search.trim())
  const query = params.toString()
  return query ? `/transport/work-queue?${query}` : '/transport/work-queue'
}
