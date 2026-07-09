import { InvoiceType, PaymentResponsibility } from '@/features/master-data/types'

export enum ClientStatus {
  Inactive = 0,
  Active = 1,
}

export const INVOICE_TYPE_LABELS: Record<InvoiceType, string> = {
  [InvoiceType.TaxInvoice]: 'فاتورة ضريبية',
  [InvoiceType.Simplified]: 'مبسطة',
  [InvoiceType.Proforma]: 'بروفورما',
}

export const INVOICE_TYPE_SHORT_LABELS: Record<InvoiceType, string> = {
  [InvoiceType.TaxInvoice]: 'ضريبية',
  [InvoiceType.Simplified]: 'مبسطة',
  [InvoiceType.Proforma]: 'بروفورما',
}

export const PAYMENT_RESPONSIBILITY_LABELS: Record<PaymentResponsibility, string> = {
  [PaymentResponsibility.Client]: 'العميل',
  [PaymentResponsibility.Agency]: 'الوكالة',
}

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  [ClientStatus.Inactive]: 'غير نشط',
  [ClientStatus.Active]: 'نشط',
}

export const CLIENT_STATUS_STYLES: Record<ClientStatus, string> = {
  [ClientStatus.Inactive]: 'bg-slate-100 text-slate-600',
  [ClientStatus.Active]: 'bg-green-100 text-green-800',
}

export function getInvoiceTypeLabel(value: number): string {
  return INVOICE_TYPE_LABELS[value as InvoiceType] ?? String(value)
}

export function getInvoiceTypeShortLabel(value: number): string {
  return INVOICE_TYPE_SHORT_LABELS[value as InvoiceType] ?? String(value)
}

export function getPaymentResponsibilityLabel(value: number): string {
  return PAYMENT_RESPONSIBILITY_LABELS[value as PaymentResponsibility] ?? String(value)
}

export function getClientStatusLabel(status: number, fallback?: string): string {
  return CLIENT_STATUS_LABELS[status as ClientStatus] ?? fallback ?? '—'
}

export function getClientStatusStyle(status: number): string {
  return CLIENT_STATUS_STYLES[status as ClientStatus] ?? 'bg-slate-100 text-slate-700'
}
