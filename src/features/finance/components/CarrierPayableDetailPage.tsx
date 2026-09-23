import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Truck, Wallet } from 'lucide-react'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { CARRIER_PAYABLE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { useCarrierPayable } from '../hooks/useCarrierPayables'
import {
  formatFinancePartyName,
  formatInvoiceDate,
  formatInvoiceMoney,
} from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import { PayCarrierPayableDialog } from './PayCarrierPayableDialog'
import type { CarrierPayableOrderItem } from '../types/carrierPayable.type'
import { t } from '@/i18n/t'

export function CarrierPayableDetailPage() {
  const { id } = useParams()
  const carrierId = Number(id)
  const { data, isLoading, isError, error, refetch } = useCarrierPayable(
    Number.isFinite(carrierId) ? carrierId : null
  )
  const [payTarget, setPayTarget] = useState<CarrierPayableOrderItem | null>(null)

  const remaining = Number(data?.remaining_total ?? 0)
  const items = data?.items ?? []
  const payments = data?.payments ?? []

  const openItems = useMemo(
    () => items.filter((item) => Number(item.remaining_amount) > 0),
    [items]
  )

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض ذمة الناقل')}
        errorMessage={t('حدث خطأ في تحميل تفاصيل ذمة الناقل')}
        onRetry={() => refetch()}
      />
    )
  }

  if (isLoading || !data) {
    return (
      <div className="animate-slide-up space-y-5">
        <TableSkeleton rows={6} cols={5} />
      </div>
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <Truck className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <Link
              to="/finance/carrier-payables"
              className="mb-1 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-navy-700"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              {t('ذمم الناقلين')}
            </Link>
            <h1 className="text-xl font-bold text-slate-800">
              {formatFinancePartyName({
                name_ar: data.name_ar,
                name_en: data.name_en,
                code: data.carrier_code,
              })}
            </h1>
            <p className="mt-0.5 font-mono text-xs text-slate-500" dir="ltr">
              {data.carrier_code ?? '—'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs text-slate-500">{t('المستحق')}</p>
          <p className="mt-1 text-lg font-semibold">
            {formatInvoiceMoney(data.accrued_total, data.currency_code)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">{t('المسدد')}</p>
          <p className="mt-1 text-lg font-semibold">
            {formatInvoiceMoney(data.paid_total, data.currency_code)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">{t('المتبقي')}</p>
          <p className="mt-1 text-lg font-semibold">
            {formatInvoiceMoney(data.remaining_total, data.currency_code)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {remaining > 0
              ? t('{{count}} أوامر غير مسددة', { count: openItems.length })
              : t('مسددة بالكامل')}
          </p>
        </div>
      </div>

      <div className="card space-y-2 p-4 text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-slate-500">{t('الهاتف')}</span>
          <span>{data.phone ?? '—'}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-slate-500">{t('البريد')}</span>
          <span dir="ltr">{data.email ?? '—'}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-slate-500">{t('جهة الاتصال')}</span>
          <span>{data.contact_person_name ?? '—'}</span>
        </div>
      </div>

      <div className="table-container">
        <div className="px-4 py-3">
          <h2 className="font-semibold text-slate-800">{t('أوامر النقل')}</h2>
        </div>
        <div className="overflow-x-auto">
          {items.length === 0 ? (
            <EmptyState icon={Truck} title="لا توجد أوامر" description="لا توجد تكلفة ناقل مُرحلة لهذا الناقل." />
          ) : (
            <table className="w-full">
              <thead>
                <tr className="table-header">
                  <th className="table-cell">{t('أمر النقل')}</th>
                  <th className="table-cell">{t('المعاملة')}</th>
                  <th className="table-cell">{t('العميل')}</th>
                  <th className="table-cell">{t('المستحق')}</th>
                  <th className="table-cell">{t('المسدد')}</th>
                  <th className="table-cell">{t('المتبقي')}</th>
                  <th className="table-cell">{t('الإجراء')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const left = Number(item.remaining_amount)
                  return (
                    <tr key={item.id} className="table-row">
                      <td className="table-cell font-mono text-sm" dir="ltr">
                        {item.order_number}
                      </td>
                      <td className="table-cell font-mono text-xs" dir="ltr">
                        {item.shipment_id ? (
                          <Link
                            to={`/shipments/${item.shipment_id}`}
                            className="text-navy-700 hover:underline"
                          >
                            {item.transaction_number ?? item.shipment_id}
                          </Link>
                        ) : (
                          (item.transaction_number ?? '—')
                        )}
                      </td>
                      <td className="table-cell">{formatFinancePartyName(item.client)}</td>
                      <td className="table-cell">
                        {formatInvoiceMoney(item.accrued_amount, item.currency_code)}
                      </td>
                      <td className="table-cell">
                        {formatInvoiceMoney(item.paid_amount, item.currency_code)}
                      </td>
                      <td className="table-cell font-medium">
                        {formatInvoiceMoney(item.remaining_amount, item.currency_code)}
                      </td>
                      <td className="table-cell">
                        <Can permission={CARRIER_PAYABLE_PERMISSIONS.pay}>
                          {left > 0 && (
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => setPayTarget(item)}
                            >
                              <Wallet className="h-3.5 w-3.5" />
                              {t('سداد')}
                            </button>
                          )}
                          {left <= 0 && <span className="text-xs text-emerald-700">{t('مسددة')}</span>}
                        </Can>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="table-container">
        <div className="px-4 py-3">
          <h2 className="font-semibold text-slate-800">{t('سجل السداد')}</h2>
        </div>
        <div className="overflow-x-auto">
          {payments.length === 0 ? (
            <EmptyState icon={Wallet} title="لا توجد سدادات" description="ستظهر هنا بعد تسجيل سداد من الصندوق أو البنك." />
          ) : (
            <table className="w-full">
              <thead>
                <tr className="table-header">
                  <th className="table-cell">{t('التاريخ')}</th>
                  <th className="table-cell">{t('أمر النقل')}</th>
                  <th className="table-cell">{t('المبلغ')}</th>
                  <th className="table-cell">{t('الحساب')}</th>
                  <th className="table-cell">{t('بواسطة')}</th>
                  <th className="table-cell">{t('ملاحظات')}</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="table-row">
                    <td className="table-cell">{formatInvoiceDate(payment.paid_at)}</td>
                    <td className="table-cell font-mono text-xs" dir="ltr">
                      {payment.order_number ?? payment.transport_order_id}
                    </td>
                    <td className="table-cell">
                      {formatInvoiceMoney(payment.amount, data.currency_code)}
                    </td>
                    <td className="table-cell">
                      {payment.account
                        ? `${payment.account.code} — ${payment.account.name_ar || payment.account.code}`
                        : '—'}
                    </td>
                    <td className="table-cell">{payment.created_by?.name ?? '—'}</td>
                    <td className="table-cell">{payment.notes ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <PayCarrierPayableDialog
        carrier={data}
        order={payTarget}
        open={payTarget != null}
        onOpenChange={(open) => {
          if (!open) setPayTarget(null)
        }}
        onPaid={() => refetch()}
      />
    </div>
  )
}
