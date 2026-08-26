import type { AuthUser } from '@/features/auth/types/auth.type'
import type { FollowUpDeliveryOrderStatus, FollowUpDeliveryOrderStatusCode } from '../types/followUp.type'
import type { Shipment } from '../types/shipment.type'
import { isRepresentativeSession, normalizeFollowUpDoStatus } from './followUpWorkspace'

export const REPRESENTATIVE_QUEUE_PAGE_LABEL = 'أذونات التسليم'
export const REPRESENTATIVE_QUEUE_PERMISSION = 'shipments.index'
export const REPRESENTATIVE_SHOW_PERMISSION = 'shipments.show'

/** Roles that may open and edit this queue even if they are not in the representative department. */
export const REPRESENTATIVE_QUEUE_PRIVILEGED_ROLES = ['developer', 'super-admin', 'admin'] as const

export const REPRESENTATIVE_DO_VIEW_PERMISSIONS = [
  'shipment-delivery-orders.show',
  'daily-updates.update-delivery-order',
] as const

export const REPRESENTATIVE_DO_UPDATE_PERMISSIONS = [
  'shipment-delivery-orders.update',
  'daily-updates.update-delivery-order',
] as const

export function representativeShipmentPath(shipmentId: number): string {
  return `/shipments/representative/${shipmentId}`
}

export function hasRepresentativeQueuePrivilegedRole(user: AuthUser | null | undefined): boolean {
  if (!user?.roles?.length) return false
  return user.roles.some((role) =>
    (REPRESENTATIVE_QUEUE_PRIVILEGED_ROLES as readonly string[]).includes(role)
  )
}

/** Nav + route access: representative department, or developer / super-admin / admin. */
export function canAccessRepresentativeQueue(user: AuthUser | null | undefined): boolean {
  return hasRepresentativeQueuePrivilegedRole(user) || isRepresentativeSession(user)
}

/**
 * Sidebar/route visibility. Privileged roles always pass.
 * Representative-department users still need the list/show permission.
 */
export function canShowRepresentativeQueue(
  user: AuthUser | null | undefined,
  hasPermission: (permission: string) => boolean,
  permission: string = REPRESENTATIVE_QUEUE_PERMISSION
): boolean {
  if (!canAccessRepresentativeQueue(user)) return false
  if (hasRepresentativeQueuePrivilegedRole(user)) return true
  return hasPermission(permission)
}

/** Representative-department employees only — not admin / super-admin / developer. */
export function isRepresentativeDepartmentOnlyUser(user: AuthUser | null | undefined): boolean {
  return isRepresentativeSession(user) && !hasRepresentativeQueuePrivilegedRole(user)
}

/** Write access is permission-based. Any permitted user may edit the same shipment. */
export function canWriteRepresentativeDeliveryOrder(options: {
  hasDoPermission: boolean
}): boolean {
  return options.hasDoPermission
}

/**
 * Optional DO-invoice attach. Visibility is documents.store only —
 * super-roles already pass via hasPermission().
 */
export function canAttachRepresentativeDoInvoice(
  hasPermission: (permission: string) => boolean
): boolean {
  return hasPermission('documents.store')
}

export const FOLLOW_UP_DO_STATUS_LABELS: Record<FollowUpDeliveryOrderStatusCode, string> = {
  not_linked: 'غير مربوط',
  linked: 'مربوط',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function shipmentClientName(shipment: Pick<Shipment, 'client'>): string {
  return shipment.client?.name_ar?.trim() || shipment.client?.name_en?.trim() || ''
}

export function shipmentArrivalPortName(
  shipment: Pick<Shipment, 'port_of_entry' | 'port_of_entry_id'>
): string {
  return (
    shipment.port_of_entry?.name_ar?.trim() ||
    shipment.port_of_entry?.name_en?.trim() ||
    shipment.port_of_entry?.name?.trim() ||
    ''
  )
}

export const DELIVERY_ORDER_FEE_CODE = 'delivery_order_fee'

export function isDeliveryOrderInvoiceDocument(doc: {
  original_name?: string | null
  document_type?: { code?: string | null; name_ar?: string; name_en?: string | null } | null
}): boolean {
  const typeHay = `${doc.document_type?.code ?? ''} ${doc.document_type?.name_ar ?? ''} ${doc.document_type?.name_en ?? ''}`.toLowerCase()
  const nameHay = `${doc.original_name ?? ''}`.toLowerCase()
  if (nameHay.includes('فاتورة إذن التسليم') || nameHay.includes('فاتورة اذن التسليم')) {
    return true
  }
  const typeLooksDo =
    typeHay.includes('delivery_order') ||
    typeHay.includes('delivery-order') ||
    typeHay.includes('do_invoice') ||
    ((typeHay.includes('اذن') || typeHay.includes('إذن')) &&
      (typeHay.includes('فاتورة') || typeHay.includes('invoice')))
  if (typeLooksDo) return true
  return (
    (nameHay.includes('invoice') || nameHay.includes('فاتورة')) &&
    (nameHay.includes('delivery') || nameHay.includes('اذن') || nameHay.includes('إذن'))
  )
}

export function shipmentContainerCount(shipment: Pick<Shipment, 'containers_count' | 'containers'>): number | null {
  if (typeof shipment.containers_count === 'number') return shipment.containers_count
  if (Array.isArray(shipment.containers)) return shipment.containers.length
  return null
}

export function hasContainerReturnEmail(value: string | null | undefined): boolean {
  return Boolean(value?.trim())
}

export function representativeDoStatusLabel(
  value: FollowUpDeliveryOrderStatus | null | undefined
): string {
  return FOLLOW_UP_DO_STATUS_LABELS[normalizeFollowUpDoStatus(value)]
}

export function isAwaitingEir(options: {
  status: FollowUpDeliveryOrderStatus | null | undefined
  email: string | null | undefined
}): boolean {
  return normalizeFollowUpDoStatus(options.status) === 'linked' && !hasContainerReturnEmail(options.email)
}

export function representativeDoSummary(shipment: Shipment): {
  status: FollowUpDeliveryOrderStatus | null
  delivery_order_number: string | null
  email: string | null
  awaitingEir: boolean
} {
  const status = shipment.delivery_order_status ?? null
  const delivery_order_number = shipment.delivery_order_number ?? null
  const email = shipment.container_return_email ?? null
  return {
    status,
    delivery_order_number,
    email,
    awaitingEir: isAwaitingEir({ status, email }),
  }
}

/** Empty is allowed. Non-empty values must look like an email. */
export function containerReturnEmailError(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  if (EMAIL_PATTERN.test(trimmed)) return null
  return 'أدخل إيميل صحيحًا لإيميل رجوع الحاوية'
}
