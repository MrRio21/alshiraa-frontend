import type { PaymentResponsibility } from '../types/shipmentWorkflow.type'
import { t } from '@/i18n/t'
import { BILLING_READINESS_REQUIREMENT_LABELS } from '@/features/transport/constants/billingReadiness.constants'

export const PAYMENT_RESPONSIBILITY_LABELS: Record<PaymentResponsibility, string> = {
  client: 'العميل',
  company: 'الشركة',
}

/**
 * Stage-transfer codes. Handing a file to accounts or closing it is gated on
 * the transport billing-readiness codes, so those labels apply here.
 */
export function getRequirementLabel(code: string): string {
  const label = BILLING_READINESS_REQUIREMENT_LABELS[code]
  return label ? t(label) : code
}
