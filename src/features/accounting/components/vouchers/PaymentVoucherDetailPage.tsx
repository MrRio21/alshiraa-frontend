import { formatDate } from '@/lib/formatDate'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Loader2, Pencil, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { localizedName } from '@/i18n/locale'
import { useAuthStore } from '@/store/authStore'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { VOUCHER_SIDES } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { PRICES_VIEW } from '../../constants/permissions'
import { usePaySlip, usePaymentVoucher } from '../../hooks/usePaymentVouchers'
import { voucherTypePermission, type PaymentVoucher } from '../../types/paymentVoucher.type'
import { PaySlipDetails } from './PaySlipDetails'
import { printRun, printSlip } from './printPdf'
import { isPayrollType, VOUCHER_TYPE_META, VOUCHER_TYPE_TONE, voucherJournal } from './voucherTypes'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge } from '../shared/DocStatusBadge'

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-800">{children}</dd>
    </div>
  )
}

function target(voucher: PaymentVoucher): string {
  if (voucher.party) return localizedName(voucher.party)
  if (voucher.expense_account) return localizedName(voucher.expense_account)
  return '—'
}

/** One payment voucher; salary and driver allowance show every line of the pay slip and print it. */
export function PaymentVoucherDetailPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const list = VOUCHER_SIDES[side].path
  const params = useParams()
  const id = Number(params.voucherId)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: voucher, isLoading } = usePaymentVoucher(id, side)
  const payroll = voucher ? isPayrollType(voucher.type) : false
  const canSlip = payroll && (side === 'yards' || hasPermission(PRICES_VIEW)) && voucher !== undefined && hasPermission(voucherTypePermission(voucher.type, side))
  const { data: slip, isLoading: slipLoading } = usePaySlip(id, canSlip, side)

  if (isLoading || !voucher) {
    return (
      <TransportListPageLayout>
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      </TransportListPageLayout>
    )
  }

  const meta = VOUCHER_TYPE_META[voucher.type]
  const TypeIcon = meta.icon
  const cancelled = voucher.status === 'cancelled'
  const mayEdit = !cancelled && hasPermission(voucherTypePermission(voucher.type, side))

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link to={list} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
            <ArrowRight className="h-4 w-4 ltr:rotate-180" />
            {side === 'yards' ? t('مصروفات وسندات صرف الساحات') : t('سندات الصرف')}
          </Link>
          <h1 className="sr-only">{voucher.number} — {meta.label}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {canSlip ? (
            <Button type="button" variant="outline" onClick={() => void printSlip(voucher.id, side)}>
              <Printer className="ms-1 h-4 w-4" />
              {t('طباعة القسيمة')}
            </Button>
          ) : null}
          {canSlip && voucher.payroll_run_id ? (
            <>
              <Button type="button" variant="outline" onClick={() => void printRun(voucher.payroll_run_id as number, 'summary', side)}>
                <Printer className="ms-1 h-4 w-4" />
                {t('الدفعة مجمعة')}
              </Button>
              <Button type="button" variant="outline" onClick={() => void printRun(voucher.payroll_run_id as number, 'detailed', side)}>
                <Printer className="ms-1 h-4 w-4" />
                {t('الدفعة تفصيلي')}
              </Button>
            </>
          ) : null}
          {mayEdit ? (
            <Button asChild variant="outline">
              <Link to={`${list}/${voucher.id}/edit`}>
                <Pencil className="ms-1 h-4 w-4" />
                {t('تعديل')}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-gradient-to-l from-slate-50 to-white p-4 sm:p-5">
          <div className="flex items-center gap-4">
            <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl', VOUCHER_TYPE_TONE[voucher.type])}>
              <TypeIcon className="h-6 w-6" aria-hidden />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn('font-mono text-xl font-bold', cancelled ? 'text-slate-400 line-through' : 'text-slate-900')}>{voucher.number}</span>
                <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغى') : t('نشط')} />
              </div>
              <p className="text-sm font-medium text-slate-600">{meta.label}</p>
              <p className="text-xs text-slate-400">{voucherJournal(voucher.type, side)}</p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-xs text-slate-500">{t('المبلغ')}</p>
            <AmountText value={voucher.amount} muted={cancelled} size="lg" />
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
          <Info label={t('تاريخ الصرف')}><span dir="ltr" className="font-mono tabular-nums">{formatDate(voucher.voucher_date)}</span></Info>
          <Info label={t('الجهة / الحساب')}>
            {target(voucher)}
            {voucher.salary_month ? <span className="ms-1 text-xs text-slate-500">({formatDate(voucher.salary_month)})</span> : null}
          </Info>
          <Info label={t('دُفع من')}>{voucher.cash_account ? localizedName(voucher.cash_account) : '—'}</Info>
          {voucher.yard ? <Info label={t('الساحة')}>{localizedName(voucher.yard)}</Info> : null}
          {voucher.shipment ? <Info label={t('الشحنة')}><span className="font-mono">{voucher.shipment.transaction_number}</span></Info> : null}
          {voucher.transport_trip ? <Info label={t('الرحلة')}><span className="font-mono">{voucher.transport_trip.trip_number}</span></Info> : null}
          {voucher.vehicle ? <Info label={t('المركبة')}>{voucher.vehicle.plate_number}</Info> : null}
          {voucher.employee_advance ? <Info label={t('طلب السلفة')}><span className="font-mono">{voucher.employee_advance.number}</span></Info> : null}
          <div className="col-span-full rounded-lg bg-slate-50 px-4 py-3"><Info label={t('البيان')}>{voucher.description ?? '—'}</Info></div>
        </dl>
      </section>

      {voucher.allocations && voucher.allocations.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-2 text-sm font-bold text-navy-700">{t('الفواتير المسددة')}</h3>
          <ul className="space-y-1 text-sm">
            {voucher.allocations.map((allocation) => (
              <li key={allocation.purchase_invoice_id} className="flex justify-between border-b border-slate-100 py-1.5 last:border-b-0">
                <span className="font-mono">{allocation.invoice?.number ?? allocation.purchase_invoice_id}</span>
                <AmountText value={allocation.amount} />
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
