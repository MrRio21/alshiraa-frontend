import type { AuthUser } from '@/features/auth/types/auth.type'
import type { FollowUpDeliveryOrderStatus, FollowUpDeliveryOrderStatusCode } from '../types/followUp.type'
import type { Shipment } from '../types/shipment.type'
import { isRepresentativeSession, normalizeFollowUpDoStatus } from './followUpWorkspace'
import { t } from '@/i18n/t'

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

/** Representative workspace: one delivery-order invoice, or two at most. */
export const MAX_REPRESENTATIVE_DO_INVOICES = 2

/**
 * Invoice attach on the representative workspace. Visibility is documents.store only —
 * super-roles already pass via hasPermission().
 */
export function canAttachRepresentativeDoInvoice(
  hasPermission: (permission: string) => boolean
): boolean {
  return hasPermission('documents.store')
}

export type RepresentativeStepState = 'done' | 'current' | 'locked'

export function canLinkDeliveryOrder(options: {
  hasInvoice: boolean
  alreadyLinked: boolean
}): boolean {
  return options.hasInvoice || options.alreadyLinked
}

export function representativeWorkflowSteps(options: {
  hasInvoice: boolean
  linked: boolean
  hasEir: boolean
  hasReturnDate?: boolean
}): { step: 1 | 2 | 3; label: string; state: RepresentativeStepState }[] {
  const returnStepDone = options.hasEir && options.hasReturnDate !== false
  return [
    { step: 1, label: t('فاتورة الإذن'), state: options.hasInvoice ? 'done' : 'current' },
    {
      step: 2,
      label: t('ربط الإذن'),
      state: options.linked ? 'done' : options.hasInvoice ? 'current' : 'locked',
    },
    {
      step: 3,
      label: t('صورة الرجوع'),
      state: !options.linked ? 'locked' : returnStepDone ? 'done' : 'current',
    },
  ]
}

export const FOLLOW_UP_DO_STATUS_LABELS: Record<FollowUpDeliveryOrderStatusCode, string> = {
  not_linked: 'غير مربوط',
  linked: 'مربوط',
}

export const CONTAINER_RETURN_EIR_FILE_PREFIX = 'صورة رجوع الحاوية (EIR)'
export const CONTAINER_RETURN_EIR_ACCEPT = 'image/jpeg,image/jpg,image/png,image/webp,image/gif'
export const EIR_IMAGE_ATTACHED_MARKER = 'eir-image@attached.local'
const EIR_IMAGE_MIMES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'] as const
const EIR_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'] as const
const EIR_IMAGE_MAX_BYTES = 5 * 1024 * 1024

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
  if (nameHay.includes(t('فاتورة إذن التسليم')) || nameHay.includes(t('فاتورة اذن التسليم'))) {
    return true
  }
  const typeLooksDo =
    typeHay.includes('delivery_order') ||
    typeHay.includes('delivery-order') ||
    typeHay.includes('do_invoice') ||
    ((typeHay.includes(t('اذن')) || typeHay.includes(t('إذن'))) &&
      (typeHay.includes(t('فاتورة')) || typeHay.includes('invoice')))
  if (typeLooksDo) return true
  return (
    (nameHay.includes('invoice') || nameHay.includes(t('فاتورة'))) &&
    (nameHay.includes('delivery') || nameHay.includes(t('اذن')) || nameHay.includes(t('إذن')))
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

export function isEirImageAttachedMarker(value: string | null | undefined): boolean {
  return value?.trim().toLowerCase() === EIR_IMAGE_ATTACHED_MARKER
}

export function isContainerReturnEirDocument(doc: {
  original_name?: string | null
  document_type?: { code?: string | null; name_ar?: string; name_en?: string | null } | null
}): boolean {
  const typeHay = `${doc.document_type?.code ?? ''} ${doc.document_type?.name_ar ?? ''} ${doc.document_type?.name_en ?? ''}`.toLowerCase()
  const nameHay = `${doc.original_name ?? ''}`.toLowerCase()
  if (nameHay.includes(t('صورة رجوع الحاوية')) || nameHay.includes(t('رجوع الحاوية (eir)'))) return true
  if (
    typeHay.includes('eir') ||
    typeHay.includes('container_return') ||
    typeHay.includes('container-return') ||
    typeHay.includes(t('رجوع الحاوية'))
  ) {
    return true
  }
  return nameHay.includes('eir') && (nameHay.includes(t('رجوع')) || nameHay.includes('return'))
}

export function containerReturnEirFileName(file: File): string {
  return `${CONTAINER_RETURN_EIR_FILE_PREFIX} - ${file.name}`
}

export function containerReturnEirImageError(file: File): string | null {
  const mime = file.type.toLowerCase()
  const lowerName = file.name.toLowerCase()
  const extensionOk = EIR_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
  const mimeOk = mime === '' ? extensionOk : EIR_IMAGE_MIMES.includes(mime as (typeof EIR_IMAGE_MIMES)[number])
  if (!mimeOk && !extensionOk) {
    return t('أرفق صورة فقط (JPG أو PNG أو WEBP أو GIF)')
  }
  if (file.size > EIR_IMAGE_MAX_BYTES) {
    return t('حجم الصورة يتجاوز الحد الأقصى 5 ميجابايت')
  }
  return null
}

export function hasContainerReturnEir(options: {
  email?: string | null
  hasImage?: boolean
}): boolean {
  if (options.hasImage) return true
  return hasContainerReturnEmail(options.email)
}

export function representativeDoStatusLabel(
  value: FollowUpDeliveryOrderStatus | null | undefined
): string {
  return t(FOLLOW_UP_DO_STATUS_LABELS[normalizeFollowUpDoStatus(value)])
}

export function isAwaitingEir(options: {
  status: FollowUpDeliveryOrderStatus | null | undefined
  email?: string | null
  hasImage?: boolean
}): boolean {
  return (
    normalizeFollowUpDoStatus(options.status) === 'linked' &&
    !hasContainerReturnEir({ email: options.email, hasImage: options.hasImage })
  )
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
