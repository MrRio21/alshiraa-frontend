import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FileText, Loader2, Printer, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { clientInvoiceKeys } from '@/lib/query-keys'
import {
  CLIENT_INVOICE_PERMISSIONS,
  getClientInvoiceStatusLabel,
  getClientInvoiceStatusVariant,
} from '../constants/clientInvoice.constants'
import {
  useClearanceReadyToIssue,
  useUnexportedClearanceInvoices,
} from '../hooks/useClientInvoices'
import { clientInvoiceService } from '../api/clientInvoiceService'
import { authorizedDownloadError, openBlobInNewTab } from '../utils/authorizedDownload'
import {
  formatFinancePartyName,
  formatInvoiceDate,
  formatInvoiceMoney,
  clearancePricingSourceLabel,
} from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import type {
  ClearanceReadyToIssueParams,
  ClientInvoice,
  ClientInvoiceStatus,
  UnexportedClearanceInvoiceParams,
} from '../types/clientInvoice.type'
import { t } from '@/i18n/t'

type Tab = 'ready' | 'unexported'
type StatusFilter = '' | ClientInvoiceStatus

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: '', label: 'كل الحالات' },
  { value: 'issued', label: 'صادرة' },
  { value: 'partially_paid', label: 'مسددة جزئياً' },
  { value: 'paid', label: 'مسددة' },
  { value: 'cancelled', label: 'ملغاة' },
]

function invoiceTxn(invoice: ClientInvoice): string {
  return (
    invoice.transaction_number?.trim() ||
    invoice.shipment?.transaction_number?.trim() ||
    '—'
  )
}

function parseTab(raw: string | null): Tab {
  return raw === 'unexported' ? 'unexported' : 'ready'
}

export function ClearanceInvoicingPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = parseTab(searchParams.get('tab'))
  const [page, setPage] = useState(1)
  const [transactionNumber, setTransactionNumber] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [status, setStatus] = useState<StatusFilter>('')
  const [printingId, setPrintingId] = useState<number | null>(null)
  const debouncedTxn = useDebouncedValue(transactionNumber, 400)

  const readyParams = useMemo((): ClearanceReadyToIssueParams => {
    const next: ClearanceReadyToIssueParams = { page, per_page: 20 }
    if (debouncedTxn.trim()) next.transaction_number = debouncedTxn.trim()
    if (clientId != null) next.client_id = clientId
    return next
  }, [page, debouncedTxn, clientId])

  const unexportedParams = useMemo((): UnexportedClearanceInvoiceParams => {
    const next: UnexportedClearanceInvoiceParams = { page, per_page: 20 }
    if (debouncedTxn.trim()) next.transaction_number = debouncedTxn.trim()
    if (clientId != null) next.client_id = clientId
    if (status) next.status = status
    return next
  }, [page, debouncedTxn, clientId, status])

  const hasFilters = Boolean(
    debouncedTxn.trim() || clientId || (tab === 'unexported' && status)
  )

  const readyQuery = useClearanceReadyToIssue(readyParams, tab === 'ready')
  const unexportedQuery = useUnexportedClearanceInvoices(unexportedParams, tab === 'unexported')

  const readyRows = getPaginatedItems(readyQuery.data)
  const unexportedRows = getPaginatedItems(unexportedQuery.data)

  const activeQuery = tab === 'ready' ? readyQuery : unexportedQuery
  const activeMeta = tab === 'ready' ? readyQuery.data?.meta : unexportedQuery.data?.meta
  const activeCount = tab === 'ready' ? readyRows.length : unexportedRows.length

  const resetFilters = () => {
    setTransactionNumber('')
    setClientId(null)
    setStatus('')
    setPage(1)
  }

  const switchTab = (next: Tab) => {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        if (next === 'ready') params.delete('tab')
        else params.set('tab', next)
        return params
      },
      { replace: true }
    )
    setPage(1)
  }

  const printAndExport = async (invoice: ClientInvoice) => {
    setPrintingId(invoice.id)
    try {
      const blob = await clientInvoiceService.print(invoice.id, { markExported: true })
      openBlobInNewTab(blob)
      await queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
      toast.success(
        invoice.invoice_number
          ? `تم تصدير وطباعة الفاتورة ${invoice.invoice_number}`
          : t('تم تصدير وطباعة الفاتورة')
      )
    } catch (err) {
      toast.error(authorizedDownloadError(err, t('تعذر طباعة فاتورة التخليص')))
    } finally {
      setPrintingId(null)
    }
  }

  if (activeQuery.isError) {
    return (
      <FinanceQueryError
        error={activeQuery.error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض فوترة التخليص')}
        errorMessage={t('حدث خطأ في تحميل بيانات فوترة التخليص')}
        onRetry={() => activeQuery.refetch()}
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
          <h1 className="text-xl font-bold text-slate-800">{t('فوترة التخليص')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            
            {t('إصدار فاتورة التخليص ثم طباعة PDF واحد لكل فاتورة وتصديرها')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={tab === 'ready' ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
          onClick={() => switchTab('ready')}
        >
          
          {t('جاهز للإصدار')}
        </button>
        <button
          type="button"
          className={tab === 'unexported' ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
          onClick={() => switchTab('unexported')}
        >
          
          {t('بانتظار الطباعة')}
        </button>
      </div>

      <div className="card space-y-3 px-4 py-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-500">{t('رقم المعاملة')}</label>
            <div className="relative">
              <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input w-full pe-9"
                dir="ltr"
                placeholder="TXN-..."
                value={transactionNumber}
                onChange={(e) => {
                  setTransactionNumber(e.target.value)
                  setPage(1)
                }}
              />
            </div>
          </div>
          <div>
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
          {tab === 'unexported' ? (
            <div>
              <label className="mb-1 block text-xs text-slate-500">{t('الحالة')}</label>
              <select
                className="input w-full"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as StatusFilter)
                  setPage(1)
                }}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value || 'all'} value={opt.value}>
                    {t(opt.label)}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
        {hasFilters ? (
          <button type="button" className="btn-secondary btn-sm" onClick={resetFilters}>
            <X className="h-4 w-4" />
            
            {t('إعادة ضبط الفلاتر')}
          </button>
        ) : null}
      </div>

      {tab === 'ready' ? (
        <div className="table-container">
          <div className="overflow-x-auto">
            <table className={`w-full table-sticky-actions ${hideCols({ 3: 'lg', 4: 'xl', 5: 'xl' })}`}>
              <thead>
                <tr className="table-header">
                  <th className="table-cell">{t('رقم المعاملة')}</th>
                  <th className="table-cell">{t('العميل')}</th>
                  <th className="table-cell">{t('رسوم الخدمة')}</th>
                  <th className="table-cell">{t('مستردات')}</th>
                  <th className="table-cell">{t('ضريبة')}</th>
                  <th className="table-cell">{t('الإجمالي المتوقع')}</th>
                  <th className="table-cell">{t('الإجراء')}</th>
                </tr>
              </thead>
              <tbody>
                {readyQuery.isLoading ? (
                  <TableSkeleton rows={8} cols={7} />
                ) : readyRows.length === 0 ? (
                  <EmptyState
                    title={
                      hasFilters
                        ? t('لا توجد شحنات تطابق عوامل التصفية')
                        : t('لا توجد شحنات جاهزة لإصدار فاتورة التخليص')
                    }
                    description={
                      hasFilters
                        ? t('جرّب تعديل البحث')
                        : t('تظهر الشحنات هنا عندما تكون هناك بنود قابلة للفوترة ولم تُصدر فاتورة تخليص بعد')
                    }
                    icon={FileText}
                    colSpan={7}
                  />
                ) : (
                  readyRows.map((row) => {
                    const canIssue = row.can_issue !== false
                    const pricing = row.pricing
                    const serviceCount = row.service_lines?.length ?? 0
                    const reimbCount = row.reimbursement_lines?.length ?? 0
                    return (
                      <tr key={row.shipment_id} className="table-row">
                        <td className="table-cell font-mono text-sm" dir="ltr">
                          {row.transaction_number?.trim() || '—'}
                        </td>
                        <td className="table-cell">{formatFinancePartyName(row.client)}</td>
                        <td className="table-cell">
                          <div className="font-medium">
                            {formatInvoiceMoney(
                              pricing?.resolved_service_amount ?? row.subtotal_service,
                              row.currency_code
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {clearancePricingSourceLabel(pricing?.resolved_source)}
                            {serviceCount > 0 ? ` · ${serviceCount} بند` : null}
                          </div>
                          {row.needs_clearance_service_amount ? (
                            <div className="mt-0.5 text-xs text-amber-700">{t('يحتاج إدخال مبلغ الخدمة')}</div>
                          ) : null}
                        </td>
                        <td className="table-cell">
                          <div className="font-medium">
                            {formatInvoiceMoney(row.subtotal_reimbursement, row.currency_code)}
                          </div>
                          {reimbCount > 0 ? (
                            <div className="mt-0.5 text-xs text-slate-500">{reimbCount}  {t('بند')}</div>
                          ) : null}
                        </td>
                        <td className="table-cell text-sm">
                          {formatInvoiceMoney(row.tax_amount, row.currency_code)}
                        </td>
                        <td className="table-cell font-semibold">
                          {formatInvoiceMoney(row.total, row.currency_code)}
                        </td>
                        <td className="table-cell">
                          <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              disabled={!canIssue}
                              onClick={() =>
                                navigate(`/finance/clearance-invoices/issue/${row.shipment_id}`)
                              }
                            >
                              
                              {t('معاينة وإصدار')}
                            </button>
                          </Can>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <div className="overflow-x-auto">
            <table className={`w-full table-sticky-actions ${hideCols({ 4: 'lg', 7: 'xl' })}`}>
              <thead>
                <tr className="table-header">
                  <th className="table-cell">{t('رقم الفاتورة')}</th>
                  <th className="table-cell">{t('رقم المعاملة')}</th>
                  <th className="table-cell">{t('العميل')}</th>
                  <th className="table-cell">{t('تاريخ الإصدار')}</th>
                  <th className="table-cell">{t('الإجمالي')}</th>
                  <th className="table-cell">{t('الحالة')}</th>
                  <th className="table-cell">{t('البنود')}</th>
                  <th className="table-cell">{t('الإجراء')}</th>
                </tr>
              </thead>
              <tbody>
                {unexportedQuery.isLoading ? (
                  <TableSkeleton rows={8} cols={8} />
                ) : unexportedRows.length === 0 ? (
                  <EmptyState
                    title={
                      hasFilters
                        ? t('لا توجد فواتير تطابق عوامل التصفية')
                        : t('لا توجد فواتير تخليص بانتظار الطباعة')
                    }
                    description={
                      hasFilters
                        ? t('جرّب تعديل البحث')
                        : t('بعد الإصدار تظهر الفاتورة هنا حتى تتم طباعتها وتصديرها')
                    }
                    icon={FileText}
                    colSpan={8}
                  />
                ) : (
                  unexportedRows.map((invoice) => {
                    const lineCount = invoice.lines?.length ?? 0
                    const busy = printingId === invoice.id
                    return (
                      <tr key={invoice.id} className="table-row">
                        <td className="table-cell font-mono text-sm" dir="ltr">
                          {invoice.invoice_number}
                        </td>
                        <td className="table-cell font-mono text-sm" dir="ltr">
                          {invoiceTxn(invoice)}
                        </td>
                        <td className="table-cell">
                          {formatFinancePartyName(invoice.client)}
                        </td>
                        <td className="table-cell text-sm">
                          {formatInvoiceDate(invoice.issue_date)}
                        </td>
                        <td className="table-cell font-medium">
                          {formatInvoiceMoney(invoice.total, invoice.currency_code)}
                        </td>
                        <td className="table-cell">
                          <StatusBadge
                            variant={getClientInvoiceStatusVariant(invoice.status)}
                            label={getClientInvoiceStatusLabel(invoice.status)}
                          />
                        </td>
                        <td className="table-cell text-sm text-slate-600">
                          {lineCount > 0 ? `${lineCount} بند` : '—'}
                        </td>
                        <td className="table-cell">
                          <Can permission={CLIENT_INVOICE_PERMISSIONS.print}>
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              disabled={busy || printingId != null}
                              onClick={() => printAndExport(invoice)}
                            >
                              {busy ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Printer className="h-4 w-4" />
                              )}
                              
                              {t('طباعة وتصدير')}
                            </button>
                          </Can>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!activeQuery.isLoading && activeCount > 0 ? (
        <Pagination meta={activeMeta} onPageChange={setPage} />
      ) : null}
    </div>
  )
}
