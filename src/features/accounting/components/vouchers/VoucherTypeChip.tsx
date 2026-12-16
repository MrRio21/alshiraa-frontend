import { cn } from '@/lib/utils'
import type { PaymentVoucherType } from '../../types/paymentVoucher.type'
import { VOUCHER_TYPE_META, VOUCHER_TYPE_TONE } from './voucherTypes'

/** The payment type as a coloured icon tile and its name. */
export function VoucherTypeChip({ type, className }: { type: PaymentVoucherType; className?: string }) {
  const meta = VOUCHER_TYPE_META[type]
  const Icon = meta.icon
  return (
    <span className={cn('inline-flex items-center gap-2 text-xs font-medium text-slate-700', className)}>
      <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', VOUCHER_TYPE_TONE[type])}>
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      {meta.label}
    </span>
  )
}
