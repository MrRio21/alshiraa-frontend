import type {
  ChargePaymentStatus,
  PaymentRequestStatus,
  PaymentResponsibility,
} from '../types/shipmentWorkflow.type'
import { t } from '@/i18n/t'
import { BILLING_READINESS_REQUIREMENT_LABELS } from '@/features/transport/constants/billingReadiness.constants'

export const CHARGE_PAYMENT_STATUS_LABELS: Record<ChargePaymentStatus, string> = {
  pending: 'غير مسدد',
  payment_requested: 'بانتظار السداد',
  paid: 'مسدد',
  cancelled: 'ملغي',
}

export const PAYMENT_RESPONSIBILITY_LABELS: Record<PaymentResponsibility, string> = {
  client: 'العميل',
  company: 'الشركة',
}

export const PAYMENT_REQUEST_STATUS_LABELS: Record<PaymentRequestStatus, string> = {
  pending: 'معلق',
  paid: 'مدفوع',
  cancelled: 'ملغى',
}

/**
 * Stage-transfer codes. Handing a file to accounts or closing it is gated on
 * the transport billing-readiness codes, so those labels apply here.
 */
export function getRequirementLabel(code: string): string {
  const label = BILLING_READINESS_REQUIREMENT_LABELS[code]
  return label ? t(label) : code
}
