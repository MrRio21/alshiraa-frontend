import { InvoiceType, PaymentResponsibility } from '@/features/master-data/types'
import { t } from '@/i18n/t'

/** Display helpers for Client V5 `is_active` boolean. */

export function getClientActiveLabel(isActive: boolean): string {
  return isActive ? t('نشط') : t('غير نشط')
}

export function getClientActiveStyle(isActive: boolean): string {
  return isActive ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'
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
  [PaymentResponsibility.Agency]: 'شركتنا',
}

export function getInvoiceTypeLabel(value: number): string {
  return t(INVOICE_TYPE_LABELS[value as InvoiceType]) ?? String(value)
}

export function getInvoiceTypeShortLabel(value: number): string {
  return t(INVOICE_TYPE_SHORT_LABELS[value as InvoiceType]) ?? String(value)
}

export function getPaymentResponsibilityLabel(value: number): string {
  return t(PAYMENT_RESPONSIBILITY_LABELS[value as PaymentResponsibility]) ?? String(value)
}

export type ClientPaymentType = 'cash' | 'credit'

/** Invoices fall due after the client's credit days, so a client with no credit terms pays cash. */
export function getClientPaymentType(client: {
  credit_days: number | null
  credit_limit: number | string | null
}): ClientPaymentType {
  return (client.credit_days ?? 0) > 0 || (parseCreditLimit(client.credit_limit) ?? 0) > 0 ? 'credit' : 'cash'
}

export function parseCreditLimit(value: number | string | null | undefined): number | null {
  if (value == null || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : null
}
