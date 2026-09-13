import type { PaymentResponsibility } from '../types/clearanceWorkflow.type'
import type { Shipment } from '../types/shipment.type'
import { PAYMENT_RESPONSIBILITY_LABELS } from './clearanceWorkflowLabels'
import { t } from '@/i18n/t'


export type NormalizedPaymentResponsibility = PaymentResponsibility

export function normalizePaymentResponsibility(
  value: Shipment['payment_responsibility'] | PaymentResponsibility | null | undefined
): NormalizedPaymentResponsibility | null {
  if (value == null || value === '') return null
  if (value === 'company' || value === 'client') return value
  if (value === 0 || value === '0') return 'company'
  if (value === 1 || value === '1') return 'client'
  const lowered = String(value).trim().toLowerCase()
  if (lowered === 'company' || lowered === 'agency') return 'company'
  if (lowered === 'client') return 'client'
  return null
}

export function getPaymentResponsibilityLabel(
  shipment: Pick<Shipment, 'payment_responsibility' | 'payment_responsibility_label'> | null | undefined
): string {
  const explicit = shipment?.payment_responsibility_label?.trim()
  if (explicit) return explicit
  const code = normalizePaymentResponsibility(shipment?.payment_responsibility)
  if (!code) return '—'
  return t(PAYMENT_RESPONSIBILITY_LABELS[code])
}

export function getPaymentResponsibilityHeadline(
  shipment: Pick<Shipment, 'payment_responsibility' | 'payment_responsibility_label'> | null | undefined
): string {
  return `مسؤولية السداد: ${getPaymentResponsibilityLabel(shipment)}`
}

export function isCompanyPaymentResponsibility(
  shipment: Pick<Shipment, 'payment_responsibility'> | null | undefined
): boolean {
  return normalizePaymentResponsibility(shipment?.payment_responsibility) === 'company'
}

export function isClientPaymentResponsibility(
  shipment: Pick<Shipment, 'payment_responsibility'> | null | undefined
): boolean {
  return normalizePaymentResponsibility(shipment?.payment_responsibility) === 'client'
}
