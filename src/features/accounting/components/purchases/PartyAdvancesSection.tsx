import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NumberInput } from '@/components/ui/number-input'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { VOUCHER_SIDES } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { PAYMENT_VOUCHERS_CARRIER_PAYMENT, PAYMENT_VOUCHERS_SUPPLIER_PAYMENT, PRICES_VIEW, YARD_VOUCHERS_SUPPLIER_PAYMENT } from '../../constants/permissions'
import { useAllocateAdvance, usePartyAdvances } from '../../hooks/usePaymentVouchers'
import type { PurchaseInvoice } from '../../types/purchaseInvoice.type'
import { fromCents, toCents } from '../expenses/expenseFormUtils'
import { AmountText } from '../shared/AmountText'

/**
 * Money already paid to the carrier / supplier on account, not yet on an
 * invoice: each payment can be applied here, up to what the invoice owes.
 */
export function PartyAdvancesSection({ side = 'transport', invoice }: { side?: InvoiceSide; invoice: PurchaseInvoice }) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const remaining = toCents(invoice.remaining_amount ?? '0')
  // the yards' amounts show to whoever works on them, without prices.view
  const allowed = side === 'yards' ? hasPermission(YARD_VOUCHERS_SUPPLIER_PAYMENT) : hasPermission(PRICES_VIEW)
    && hasPermission(invoice.party_type === 'carrier' ? PAYMENT_VOUCHERS_CARRIER_PAYMENT : PAYMENT_VOUCHERS_SUPPLIER_PAYMENT)
  const open = invoice.status !== 'cancelled' && invoice.payment_method === 'credit' && remaining > 0
  const { data: advances = [], isLoading } = usePartyAdvances(invoice.party_type, invoice.party_id, allowed && open, invoice.yard?.id)
  const allocate = useAllocateAdvance(side)
  const [amounts, setAmounts] = useState<Record<number, string>>({})

  if (!allowed || !open || (!isLoading && advances.length === 0)) return null

  return (
    <section className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/40 p-4" data-testid="party-advances">
      <div className="flex items-center gap-2">
        <Wallet className="h-4 w-4 text-teal-700" aria-hidden />
        <h2 className="text-sm font-semibold text-slate-800">
          {invoice.party_type === 'carrier' ? t('دفعات مقدمة للناقل') : t('دفعات مقدمة للمورد')}
        </h2>
        <span className="text-xs text-slate-500">{t('مبالغ دُفعت تحت الحساب ولم تُخصم من فاتورة بعد')}</span>
      </div>
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      ) : (
        <ul className="divide-y divide-teal-100 rounded-lg border border-teal-100 bg-white">
          {advances.map((advance) => {
            const suggested = fromCents(Math.min(toCents(advance.unallocated), remaining))
            const value = amounts[advance.id] ?? suggested
            return (
              <li key={advance.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 text-sm">
                <Link to={`${VOUCHER_SIDES[side].path}/${advance.id}`} className="font-mono font-semibold text-navy-700 hover:underline">
                  {advance.number}
                </Link>
                <span className="text-xs tabular-nums text-slate-500">{formatDate(advance.voucher_date)}</span>
                <span className="text-xs text-slate-500">
                  {t('المتاح')}: <AmountText value={advance.unallocated} size="sm" className="font-semibold text-teal-700" />
                </span>
                <div className="ms-auto flex items-center gap-2">
                  <NumberInput
                    aria-label={`${t('المبلغ المخصوم من')} ${advance.number}`}
                    value={value}
                    onValueChange={(next) => setAmounts((current) => ({ ...current, [advance.id]: next }))}
                    className="h-8 w-28"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={allocate.isPending || toCents(value) <= 0}
                    onClick={() => allocate.mutate(
                      { voucherId: advance.id, invoiceId: invoice.id, amount: Number(value) },
                      { onSuccess: () => setAmounts((current) => { const next = { ...current }; delete next[advance.id]; return next }) },
                    )}
                  >
                    {t('خصم من الفاتورة')}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
