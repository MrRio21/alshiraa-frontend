import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Handshake, Search, Wallet } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { BrokerSelect } from '@/features/brokers/components/BrokerSelect'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { useBrokerCommissions } from '../hooks/useClientInvoices'
import { formatFinancePartyName, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import { PayBrokerCommissionDialog } from './PayBrokerCommissionDialog'
import type { BrokerCommissionListParams, ClientInvoice } from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

function remaining(invoice: ClientInvoice): number {
  return Number(invoice.broker_commission_remaining_amount ?? 0)
}

function BrokerCommissionRow({
  invoice,
  onPay,
}: {
  invoice: ClientInvoice
  onPay: (invoice: ClientInvoice) => void
}) {
  const left = remaining(invoice)
  const percentage =
    invoice.broker_commission_percentage != null
      ? `${Number(invoice.broker_commission_percentage)}%`
      : '—'

  return (
    <tr className="table-row">
      <td className="table-cell">
        <Link
          to={`/finance/invoices/${invoice.id}`}
          className="font-mono text-sm font-semibold text-navy-700 hover:underline"
          dir="ltr"
        >
          {invoice.invoice_number}
        </Link>
      </td>
      <td className="table-cell font-mono text-xs" dir="ltr">
        {invoice.transaction_number ?? invoice.shipment?.transaction_number ?? '—'}
      </td>
      <td className="table-cell">{formatFinancePartyName(invoice.broker)}</td>
      <td className="table-cell" dir="ltr">
        {percentage}
      </td>
      <td className="table-cell">
        {formatInvoiceMoney(invoice.broker_commission_amount, invoice.currency_code)}
      </td>
      <td className="table-cell font-medium">
        {formatInvoiceMoney(left, invoice.currency_code)}
      </td>
      <td className="table-cell">
        <Can permission={CLIENT_INVOICE_PERMISSIONS.collect}>
          {left > 0 && (
            <button type="button" className="btn-primary btn-sm" onClick={() => onPay(invoice)}>
              <Wallet className="h-3.5 w-3.5" />
              {t('سداد')}
            </button>
          )}
          {left <= 0 && <span className="text-xs text-emerald-700">{t('مسددة')}</span>}
        </Can>
      </td>
    </tr>
  )
}

export function BrokerCommissionsPage() {
  const [page, setPage] = useState(1)
  const [transactionNumber, setTransactionNumber] = useState('')
  const [brokerId, setBrokerId] = useState<number | null>(null)
  const [status, setStatus] = useState<BrokerCommissionListParams['status']>('outstanding')
  const [payTarget, setPayTarget] = useState<ClientInvoice | null>(null)
  const debouncedTxn = useDebouncedValue(transactionNumber, 400)

  const listParams = useMemo(
    (): BrokerCommissionListParams => ({
      page,
      per_page: 20,
      transaction_number: debouncedTxn.trim() || undefined,
      broker_id: brokerId ?? undefined,
      status,
    }),
    [page, debouncedTxn, brokerId, status]
  )

  const { data, isLoading, isError, error, refetch } = useBrokerCommissions(listParams)
  const invoices = getPaginatedItems(data)

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض عمولات الوسطاء')}
        errorMessage={t('حدث خطأ في تحميل عمولات الوسطاء')}
        onRetry={() => refetch()}
      />
    )
  }

  let body: ReactNode
  if (isLoading) {
    body = <TableSkeleton rows={8} cols={6} />
  } else if (invoices.length === 0) {
    body = (
      <EmptyState
        icon={Handshake}
        title="لا توجد عمولات"
        description="تظهر العمولة هنا بعد إصدار فاتورة لشحنة عليها وسيط."
      />
    )
  } else {
    body = invoices.map((invoice) => (
      <BrokerCommissionRow key={invoice.id} invoice={invoice} onPay={setPayTarget} />
    ))
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <Handshake className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('عمولات الوسطاء')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('سداد نسبة الوسيط من حساب الصندوق أو البنك إلى حساب الوسيط')}
          </p>
        </div>
      </div>

      <div className="card flex flex-wrap items-end gap-3 px-4 py-3">
        <div className="min-w-0 w-full flex-1 sm:min-w-[180px]">
          <label className="mb-1 block text-xs text-slate-500">{t('رقم المعاملة أو الفاتورة')}</label>
          <div className="relative">
            <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input w-full pe-9"
              dir="ltr"
              value={transactionNumber}
              onChange={(e) => {
                setTransactionNumber(e.target.value)
                setPage(1)
              }}
            />
          </div>
        </div>
        <div className="min-w-0 w-full flex-1 sm:min-w-[200px]">
          <label className="mb-1 block text-xs text-slate-500">{t('الوسيط')}</label>
          <BrokerSelect
            value={brokerId}
            onChange={(id) => {
              setBrokerId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel={t('كل الوسطاء')}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">{t('الحالة')}</label>
          <select
            className="input min-w-[160px]"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as BrokerCommissionListParams['status'])
              setPage(1)
            }}
          >
            <option value="outstanding">{t('غير مسددة')}</option>
            <option value="paid">{t('مسددة')}</option>
            <option value="all">{t('الكل')}</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full ${hideCols({ 2: 'lg', 4: 'lg' })}`}>
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('الفاتورة')}</th>
                <th className="table-cell">{t('المعاملة')}</th>
                <th className="table-cell">{t('الوسيط')}</th>
                <th className="table-cell">{t('النسبة')}</th>
                <th className="table-cell">{t('العمولة')}</th>
                <th className="table-cell">{t('المتبقي')}</th>
                <th className="table-cell">{t('الإجراء')}</th>
              </tr>
            </thead>
            <tbody>{body}</tbody>
          </table>
        </div>
      </div>

      {!isLoading && invoices.length > 0 ? (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      ) : null}

      <PayBrokerCommissionDialog
        invoice={payTarget}
        open={payTarget != null}
        onOpenChange={(open) => {
          if (!open) setPayTarget(null)
        }}
        onPaid={() => refetch()}
      />
    </div>
  )
}
