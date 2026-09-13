import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, FileText, Search } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  CLIENT_INVOICE_PERMISSIONS,
  getClientInvoiceStatusLabel,
  getClientInvoiceStatusVariant,
} from '../constants/clientInvoice.constants'
import { CLIENT_INVOICE_SOURCE_LABELS } from '../constants/finance.constants'
import { useClientInvoices } from '../hooks/useClientInvoices'
import { formatFinancePartyName, formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { CollectInvoiceDialog } from './CollectInvoiceDialog'
import { FinanceQueryError } from './FinanceQueryError'
import { ViewClientInvoiceButton } from './ViewClientInvoiceButton'
import type { ClientInvoice, ClientInvoiceSource, ClientInvoiceStatus } from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

function invoiceTxn(invoice: ClientInvoice): string {
  return (
    invoice.transaction_number?.trim() ||
    invoice.shipment?.transaction_number?.trim() ||
    '—'
  )
}

const SOURCE_OPTIONS: Array<{ value: '' | ClientInvoiceSource; label: string }> = [
  { value: '', label: 'كل المصادر' },
  { value: 'clearance', label: t(CLIENT_INVOICE_SOURCE_LABELS.clearance) },
  { value: 'transport', label: t(CLIENT_INVOICE_SOURCE_LABELS.transport) },
  { value: 'yard', label: t(CLIENT_INVOICE_SOURCE_LABELS.yard) },
  { value: 'combined', label: t(CLIENT_INVOICE_SOURCE_LABELS.combined) },
]

const STATUS_OPTIONS: Array<{ value: '' | ClientInvoiceStatus; label: string }> = [
  { value: '', label: 'كل الحالات' },
  { value: 'issued', label: 'صادرة' },
  { value: 'partially_paid', label: 'مسددة جزئياً' },
  { value: 'paid', label: 'مسددة' },
  { value: 'cancelled', label: 'ملغاة' },
]

export function ClientInvoicesPage() {
  const [page, setPage] = useState(1)
  const [transactionNumber, setTransactionNumber] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [source, setSource] = useState<'' | ClientInvoiceSource>('')
  const [status, setStatus] = useState<'' | ClientInvoiceStatus>('')
  const [collectTarget, setCollectTarget] = useState<ClientInvoice | null>(null)
  const debouncedTxn = useDebouncedValue(transactionNumber, 400)

  const listParams = useMemo(
    () => ({
      page,
      per_page: 20,
      transaction_number: debouncedTxn.trim() || undefined,
      client_id: clientId ?? undefined,
      source: source || undefined,
      status: status || undefined,
    }),
    [page, debouncedTxn, clientId, source, status]
  )

  const { data, isLoading, isError, error, refetch } = useClientInvoices(listParams)
  const invoices = getPaginatedItems(data)

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض فواتير العملاء')}
        errorMessage={t('حدث خطأ في تحميل الفواتير')}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <FileText className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('سجل الفواتير')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            
            {t('فواتير التخليص والنقل والساحات الصادرة من النظام')}
          </p>
        </div>
      </div>

      <div className="card flex flex-wrap items-end gap-3 px-4 py-3">
        <div className="min-w-0 w-full flex-1 sm:min-w-[180px]">
          <label className="mb-1 block text-xs text-slate-500">{t('رقم المعاملة')}</label>
          <div className="relative">
            <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input w-full pe-9"
              dir="ltr"
              placeholder="TXN-…"
              value={transactionNumber}
              onChange={(e) => {
                setTransactionNumber(e.target.value)
                setPage(1)
              }}
            />
          </div>
        </div>
        <div className="min-w-0 w-full flex-1 sm:min-w-[200px]">
          <label className="mb-1 block text-xs text-slate-500">{t('العميل')}</label>
          <ClientSelect
            value={clientId}
            onChange={(id) => {
              setClientId(id)
              setPage(1)
            }}
            emptyLabel={t('كل العملاء')}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">{t('المصدر')}</label>
          <select
            className="input"
            value={source}
            onChange={(e) => {
              setSource(e.target.value as '' | ClientInvoiceSource)
              setPage(1)
            }}
          >
            {SOURCE_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">{t('الحالة')}</label>
          <select
            className="input"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as '' | ClientInvoiceStatus)
              setPage(1)
            }}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 4: 'lg', 5: 'xl', 7: 'lg' })}`}>
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('رقم الفاتورة')}</th>
                <th className="table-cell">{t('رقم المعاملة')}</th>
                <th className="table-cell">{t('العميل')}</th>
                <th className="table-cell">{t('المصدر')}</th>
                <th className="table-cell">{t('التاريخ')}</th>
                <th className="table-cell">{t('الإجمالي')}</th>
                <th className="table-cell">{t('المتبقي')}</th>
                <th className="table-cell">{t('الحالة')}</th>
                <th className="table-cell">{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : invoices.length === 0 ? (
                <EmptyState title={t('لا توجد فواتير')} description={t('لم يصدر النظام فواتير تطابق عوامل التصفية')} />
              ) : (
                invoices.map((invoice) => (
                  <tr key={invoice.id} className="table-row">
                    <td className="table-cell font-mono" dir="ltr">
                      {invoice.invoice_number}
                    </td>
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {invoiceTxn(invoice)}
                    </td>
                    <td className="table-cell">{formatFinancePartyName(invoice.client)}</td>
                    <td className="table-cell">
                      {t(CLIENT_INVOICE_SOURCE_LABELS[invoice.source as ClientInvoiceSource]) ??
                        invoice.source ??
                        '—'}
                    </td>
                    <td className="table-cell">{formatInvoiceDate(invoice.issue_date)}</td>
                    <td className="table-cell">
                      {formatInvoiceMoney(invoice.total, invoice.currency_code)}
                    </td>
                    <td className="table-cell">
                      {formatInvoiceMoney(invoice.remaining_amount, invoice.currency_code)}
                    </td>
                    <td className="table-cell">
                      <StatusBadge
                        variant={getClientInvoiceStatusVariant(invoice.status)}
                        label={getClientInvoiceStatusLabel(invoice.status)}
                      />
                    </td>
                    <td className="table-cell">
                      <div className="flex flex-wrap items-center gap-2">
                        <Can permission={CLIENT_INVOICE_PERMISSIONS.show}>
                          <Link to={`/finance/invoices/${invoice.id}`} className="btn-secondary btn-sm">
                            <Eye className="h-4 w-4" />
                            
                            {t('عرض')}
                          </Link>
                        </Can>
                        <ViewClientInvoiceButton invoice={invoice} />
                        <Can permission={CLIENT_INVOICE_PERMISSIONS.collect}>
                          {invoice.status === 'issued' || invoice.status === 'partially_paid' ? (
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => setCollectTarget(invoice)}
                            >
                              
                              {t('تحصيل')}
                            </button>
                          ) : null}
                        </Can>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <CollectInvoiceDialog
        invoice={collectTarget}
        open={collectTarget != null}
        onOpenChange={(open) => {
          if (!open) setCollectTarget(null)
        }}
      />
    </div>
  )
}
