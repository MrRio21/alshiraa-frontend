import type { AuthUser } from '@/features/auth/types/auth.type'
import type { ShipmentCharge } from '../types/clearanceWorkflow.type'
import { CHARGE_PAYMENT_STATUS_LABELS } from './clearanceWorkflowLabels'
import { DELIVERY_ORDER_FEE_CODE } from './representativeQueue'
import { t } from '@/i18n/t'


export const SHIPMENT_INVOICES_INDEX_PERMISSION = 'shipment-invoices.index'
export const SHIPMENT_INVOICES_STORE_PERMISSION = 'shipment-invoices.store'
export const SHIPMENT_INVOICES_SHOW_PERMISSION = 'shipment-invoices.show'

export function isClientAuthUser(user: AuthUser | null | undefined): boolean {
  if (!user?.roles?.length) return false
  return user.roles.some((role) => role === 'client')
}

export function canViewShipmentInvoices(
  user: AuthUser | null | undefined,
  hasPermission: (permission: string) => boolean
): boolean {
  if (isClientAuthUser(user)) return false
  return hasPermission(SHIPMENT_INVOICES_INDEX_PERMISSION)
}

export function canUploadShipmentInvoices(
  user: AuthUser | null | undefined,
  hasPermission: (permission: string) => boolean
): boolean {
  if (isClientAuthUser(user)) return false
  return hasPermission(SHIPMENT_INVOICES_STORE_PERMISSION)
}

export function canDownloadShipmentInvoices(
  user: AuthUser | null | undefined,
  hasPermission: (permission: string) => boolean
): boolean {
  if (isClientAuthUser(user)) return false
  return hasPermission(SHIPMENT_INVOICES_SHOW_PERMISSION)
}

export function invoiceTypeLabel(invoice: ShipmentCharge): string {
  const type = invoice.invoice_type ?? invoice.charge_type
  return type?.name_ar?.trim() || type?.name_en?.trim() || type?.code?.trim() || '—'
}

export function invoiceDepartmentLabel(invoice: ShipmentCharge): string {
  return (
    invoice.source_department?.name_ar?.trim() ||
    invoice.source_department?.name_en?.trim() ||
    invoice.source_department?.code?.trim() ||
    '—'
  )
}

export function invoiceUploaderLabel(invoice: ShipmentCharge): string {
  if (invoice.created_by_user?.name?.trim()) return invoice.created_by_user.name.trim()
  if (invoice.uploaded_by && typeof invoice.uploaded_by === 'object' && invoice.uploaded_by.name?.trim()) {
    return invoice.uploaded_by.name.trim()
  }
  return '—'
}

export function invoicePaymentStatusLabel(invoice: ShipmentCharge): string {
  const requestStatus = invoice.payment_request?.status
  if (requestStatus === 'paid') return t(CHARGE_PAYMENT_STATUS_LABELS.paid)
  if (requestStatus === 'pending' || requestStatus === 'payment_requested') {
    return t(CHARGE_PAYMENT_STATUS_LABELS.payment_requested)
  }
  if (requestStatus === 'cancelled') return t(CHARGE_PAYMENT_STATUS_LABELS.cancelled)
  return t(CHARGE_PAYMENT_STATUS_LABELS[invoice.payment_status]) ?? invoice.payment_status ?? '—'
}

export function invoicePaymentStatusTone(
  invoice: ShipmentCharge
): 'paid' | 'pending' | 'cancelled' | 'other' {
  const status = invoice.payment_request?.status ?? invoice.payment_status
  if (status === 'paid') return 'paid'
  if (status === 'cancelled') return 'cancelled'
  if (status === 'pending' || status === 'payment_requested') return 'pending'
  return 'other'
}

export function isDeliveryOrderInvoice(invoice: ShipmentCharge): boolean {
  const code = invoice.invoice_type?.code ?? invoice.charge_type?.code
  return code === DELIVERY_ORDER_FEE_CODE
}

export function hasDeliveryOrderInvoice(invoices: ShipmentCharge[]): boolean {
  return invoices.some((invoice) => isDeliveryOrderInvoice(invoice) && Boolean(invoice.has_invoice || invoice.invoice))
}
