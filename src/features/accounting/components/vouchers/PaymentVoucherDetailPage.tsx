import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Loader2, Pencil, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { localizedName } from '@/i18n/locale'
import { useAuthStore } from '@/store/authStore'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { PRICES_VIEW } from '../../constants/permissions'
import { usePaySlip, usePaymentVoucher } from '../../hooks/usePaymentVouchers'
import { voucherTypePermission, type PaymentVoucher } from '../../types/paymentVoucher.type'
import { PaySlipDetails } from './PaySlipDetails'
import { printRun, printSlip } from './printPdf'
import { isPayrollType, VOUCHER_TYPE_META } from './voucherTypes'

const LIST = '/accounting/payment-vouchers'

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <div className="mt-0.5 text-sm font-medium text-slate-800">{children}</div>
    </div>
  )
}

function target(voucher: PaymentVoucher): string {
  if (voucher.party) return localizedName(voucher.party)
  if (voucher.expense_account) return localizedName(voucher.expense_account)
  return '—'
}

/** One payment voucher; salary and driver allowance show every line of the pay slip and print it. */
export function PaymentVoucherDetailPage() {
  const params = useParams()
  const id = Number(params.voucherId)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: voucher, isLoading } = usePaymentVoucher(id)
  const payroll = voucher ? isPayrollType(voucher.type) : false
  const canSlip = payroll && hasPermission(PRICES_VIEW) && voucher !== undefined && hasPermission(voucherTypePermission(voucher.type))
  const { data: slip, isLoading: slipLoading } = usePaySlip(id, canSlip)

  if (isLoading || !voucher) {
    return (
      <TransportListPageLayout>
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      </TransportListPageLayout>
    )
  }

  const meta = VOUCHER_TYPE_META[voucher.type]
  const cancelled = voucher.status === 'cancelled'
  const mayEdit = !cancelled && hasPermission(voucherTypePermission(voucher.type))

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
            <ArrowRight className="h-4 w-4" />
            {t('سندات الصرف')}
          </Link>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <span className={cn('font-mono', cancelled && 'text-slate-400 line-through')}>{voucher.number}</span>
            <span className="text-base font-medium text-slate-500">— {meta.label}</span>
            {cancelled ? <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{t('ملغى')}</span> : null}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {canSlip ? (
            <Button type="button" variant="outline" onClick={() => void printSlip(voucher.id)}>
              <Printer className="ms-1 h-4 w-4" />
              {t('طباعة القسيمة')}
            </Button>
          ) : null}
          {canSlip && voucher.payroll_run_id ? (
            <>
              <Button type="button" variant="outline" onClick={() => void printRun(voucher.payroll_run_id as number, 'summary')}>
                <Printer className="ms-1 h-4 w-4" />
                {t('الدفعة مجمعة')}
              </Button>
              <Button type="button" variant="outline" onClick={() => void printRun(voucher.payroll_run_id as number, 'detailed')}>
                <Printer className="ms-1 h-4 w-4" />
                {t('الدفعة تفصيلي')}
              </Button>
            </>
          ) : null}
          {mayEdit ? (
            <Button asChild variant="outline">
              <Link to={`${LIST}/${voucher.id}/edit`}>
                <Pencil className="ms-1 h-4 w-4" />
                {t('تعديل')}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-4">
        <Info label={t('تاريخ الصرف')}><span dir="ltr" className="font-mono">{voucher.voucher_date ?? '—'}</span></Info>
        <Info label={t('الجهة / الحساب')}>
          {target(voucher)}
          {voucher.salary_month ? <span className="ms-1 text-xs text-slate-500">({voucher.salary_month})</span> : null}
        </Info>
        <Info label={t('اتدفع من')}>{voucher.cash_account ? localizedName(voucher.cash_account) : '—'}</Info>
        <Info label={t('المبلغ')}><span dir="ltr" className="font-mono">{voucher.amount === null ? '—' : formatMoney(voucher.amount)}</span></Info>
        {voucher.shipment ? <Info label={t('الشحنة')}><span className="font-mono">{voucher.shipment.transaction_number}</span></Info> : null}
        {voucher.transport_trip ? <Info label={t('الرحلة')}><span className="font-mono">{voucher.transport_trip.trip_number}</span></Info> : null}
        {voucher.vehicle ? <Info label={t('العربية')}>{voucher.vehicle.plate_number}</Info> : null}
        {voucher.employee_advance ? <Info label={t('طلب السلفة')}><span className="font-mono">{voucher.employee_advance.number}</span></Info> : null}
        <div className="col-span-full"><Info label={t('البيان')}>{voucher.description ?? '—'}</Info></div>
      </div>

      {voucher.allocations && voucher.allocations.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-2 text-sm font-bold text-navy-700">{t('الفواتير المسددة')}</h3>
          <ul className="space-y-1 text-sm">
            {voucher.allocations.map((allocation) => (
              <li key={allocation.purchase_invoice_id} className="flex justify-between">
                <span className="font-mono">{allocation.invoice?.number ?? allocation.purchase_invoice_id}</span>
                <span dir="ltr" className="font-mono">{allocation.amount === null ? '—' : formatMoney(allocation.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {canSlip ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          {slipLoading || !slip ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" /> : <PaySlipDetails slip={slip} />}
        </div>
      ) : null}
    </TransportListPageLayout>
  )
}
