import { TRANSPORT_ORDER_PERMISSIONS } from '@/features/transport/constants/transportOrder.constants'
import type { ClientInvoiceStatus } from '../types/clientInvoice.type'
import { t } from '@/i18n/t'


export const CARRIER_PAYABLE_PERMISSIONS = {
  index: 'carrier-payables.index',
  show: 'carrier-payables.show',
  pay: 'carrier-payables.pay',
} as const

export const CLIENT_INVOICE_PERMISSIONS = {
  index: 'client-invoices.index',
  show: 'client-invoices.show',
  store: 'client-invoices.store',
  collect: 'client-invoices.collect',
  print: 'client-invoices.print',
} as const

export const FINANCE_TRANSPORT_INVOICE_READ_PERMISSIONS = {
  ordersIndex: TRANSPORT_ORDER_PERMISSIONS.index,
  ordersShow: TRANSPORT_ORDER_PERMISSIONS.show,
  billingReadiness: TRANSPORT_ORDER_PERMISSIONS.billingReadiness,
  costSummary: TRANSPORT_ORDER_PERMISSIONS.costSummary,
} as const

export const CLIENT_INVOICE_STATUS_LABELS: Record<ClientInvoiceStatus, string> = {
  issued: 'صادرة',
  partially_paid: 'مسددة جزئياً',
  paid: 'مسددة',
  cancelled: 'ملغاة',
}

export function getClientInvoiceStatusLabel(status: string | null | undefined): string {
  if (!status) return '—'
  return t(CLIENT_INVOICE_STATUS_LABELS[status as ClientInvoiceStatus]) ?? status
}

export function getClientInvoiceStatusVariant(
  status: string | null | undefined
): 'success' | 'warning' | 'info' | 'danger' | 'neutral' {
  switch (status) {
    case 'paid':
      return 'success'
    case 'partially_paid':
      return 'warning'
    case 'issued':
      return 'info'
    case 'cancelled':
      return 'danger'
    default:
      return 'neutral'
  }
}
