import { getPaymentResponsibilityHeadline, normalizePaymentResponsibility } from '../../utils/paymentResponsibility'
import type { Shipment } from '../../types/shipment.type'

interface PaymentResponsibilityBadgeProps {
  shipment: Pick<Shipment, 'payment_responsibility' | 'payment_responsibility_label'>
  size?: 'sm' | 'md'
}

export function PaymentResponsibilityBadge({
  shipment,
  size = 'md',
}: PaymentResponsibilityBadgeProps) {
  const code = normalizePaymentResponsibility(shipment.payment_responsibility)
  const label = getPaymentResponsibilityHeadline(shipment)
  const tone =
    code === 'company'
      ? 'bg-violet-100 text-violet-900 border-violet-200'
      : code === 'client'
        ? 'bg-sky-100 text-sky-900 border-sky-200'
        : 'bg-slate-100 text-slate-700 border-slate-200'

  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full border font-medium break-words ${
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${tone}`}
    >
      {label}
    </span>
  )
}
