import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, FileText, Search, X } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { CLIENT_INVOICE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { useShipmentInvoiceBoard } from '../hooks/useClientInvoices'
import { formatFinancePartyName, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import {
  boardReasonText,
  summarizeBoardCard,
  type ShipmentInvoiceBoardPhase,
  type ShipmentInvoiceBoardSummary,
} from '../utils/shipmentInvoiceBoard'
import { CollectInvoiceDialog } from './CollectInvoiceDialog'
import { FinanceQueryError } from './FinanceQueryError'
import { ViewClientInvoiceButton } from './ViewClientInvoiceButton'
import type {
  ClientInvoice,
  ShipmentInvoiceBoardCard,
  ShipmentInvoiceBoardParams,
  ShipmentInvoiceBoardStatusFilter,
} from '../types/clientInvoice.type'
import { CloseShipmentForFinanceButton } from '@/features/transport/components/workflow/CloseShipmentForFinanceButton'
import { t } from '@/i18n/t'

type StatusFilter = '' | ShipmentInvoiceBoardStatusFilter

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ready_to_issue', label: 'جاهزة للإصدار' },
  { value: 'not_ready_to_issue', label: 'غير جاهزة' },
  { value: 'issued', label: 'صادرة' },
  { value: 'partially_paid', label: 'للتحصيل' },
  { value: 'paid', label: 'مسددة' },
  { value: '', label: 'الكل' },
]

function phasePresentation(phase: ShipmentInvoiceBoardPhase): {
  variant: 'success' | 'warning' | 'info' | 'neutral'
  label: string
} {
  switch (phase) {
    case 'ready':
      return { variant: 'success', label: t('جاهزة للإصدار') }
    case 'waiting':
      return { variant: 'warning', label: t('غير جاهزة') }
    case 'issued':
      return { variant: 'info', label: t('صادرة') }
    case 'partial':
      return { variant: 'warning', label: t('للتحصيل') }
    case 'paid':
      return { variant: 'success', label: t('مسددة') }
  }
}

export function ShipmentInvoicingBoardPage() {
  const [page, setPage] = useState(1)
  const [transactionNumber, setTransactionNumber] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [status, setStatus] = useState<StatusFilter>('ready_to_issue')
  const debouncedTxn = useDebouncedValue(transactionNumber, 400)

  const [collectTarget, setCollectTarget] = useState<ClientInvoice | null>(null)

  const params = useMemo((): ShipmentInvoiceBoardParams => {
    const next: ShipmentInvoiceBoardParams = { page, per_page: 20 }
    if (debouncedTxn.trim()) next.transaction_number = debouncedTxn.trim()
    if (clientId != null) next.client_id = clientId
    if (status) next.status = status
    return next
  }, [page, debouncedTxn, clientId, status])

  const { data, isLoading, isError, error, refetch } = useShipmentInvoiceBoard(params)
  const cards = getPaginatedItems(data)
  const hasSearch = Boolean(debouncedTxn.trim() || clientId)
  const hasFilters = hasSearch || status !== 'ready_to_issue'

  const resetFilters = () => {
    setTransactionNumber('')
    setClientId(null)
    setStatus('ready_to_issue')
    setPage(1)
  }

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض لوحة فوترة الشحنات')}
        errorMessage={t('حدث خطأ في تحميل لوحة الفوترة')}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('فوترة الشحنات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('فاتورة واحدة لكل شحنة. أصدرها ثم حصّلها.')}
          </p>
        </div>
        <Can permission={CLIENT_INVOICE_PERMISSIONS.index}>
          <Link to="/finance/invoices" className="btn-secondary btn-sm">
            {t('سجل الفواتير')}
          </Link>
        </Can>
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value || 'all'}
            type="button"
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              status === tab.value
                ? 'bg-white text-navy-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            onClick={() => {
              setStatus(tab.value)
              setPage(1)
            }}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input w-full pe-9"
            dir="ltr"
            placeholder={t('رقم المعاملة')}
            value={transactionNumber}
            onChange={(e) => {
              setTransactionNumber(e.target.value)
              setPage(1)
            }}
            aria-label={t('رقم المعاملة')}
          />
        </div>
        <ClientSelect
          value={clientId}
          onChange={(id) => {
            setClientId(id)
            setPage(1)
          }}
          emptyLabel={t('كل العملاء')}
        />
      </div>
      {hasFilters ? (
        <button type="button" className="btn-secondary btn-sm" onClick={resetFilters}>
          <X className="h-4 w-4" />
          {t('إعادة ضبط الفلاتر')}
        </button>
      ) : null}

      <div className="space-y-2 md:hidden">
        {isLoading ? (
          <div className="card px-4 py-8 text-center text-sm text-slate-500">{t('جاري التحميل…')}</div>
        ) : cards.length === 0 ? (
          <div className="card px-4 py-10 text-center">
            <p className="font-semibold text-slate-600">{t('لا توجد شحنات')}</p>
            <p className="mt-1 text-sm text-slate-400">
              {hasSearch
                ? t('لا توجد نتائج تطابق عوامل التصفية')
                : status === 'ready_to_issue'
                  ? t('لا توجد شحنات جاهزة لإصدار الفاتورة')
                  : t('لا توجد شحنات في هذه الحالة')}
            </p>
          </div>
        ) : (
          cards.map((card) => (
            <ShipmentInvoiceCard
              key={card.shipment_id}
              card={card}
              onCollect={setCollectTarget}
            />
          ))
        )}
      </div>

      <div className="table-container hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full table-sticky-actions">
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('الشحنة')}</th>
                <th className="table-cell">{t('يشمل')}</th>
                <th className="table-cell">{t('الحالة')}</th>
                <th className="table-cell">{t('المبلغ')}</th>
                <th className="table-cell">{t('إجراء')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={5} />
              ) : cards.length === 0 ? (
                <EmptyBoard hasSearch={hasSearch} status={status} />
              ) : (
                cards.map((card) => (
                  <ShipmentInvoiceRow
                    key={card.shipment_id}
                    card={card}
                    onCollect={setCollectTarget}
                  />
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
        onCollected={() => refetch()}
      />
    </div>
  )
}

function EmptyBoard({ hasSearch, status }: { hasSearch: boolean; status: StatusFilter }) {
  return (
    <EmptyState
      icon={FileText}
      title={t('لا توجد شحنات')}
      description={
        hasSearch
          ? t('لا توجد نتائج تطابق عوامل التصفية')
          : status === 'ready_to_issue'
            ? t('لا توجد شحنات جاهزة لإصدار الفاتورة')
            : t('لا توجد شحنات في هذه الحالة')
      }
    />
  )
}

function ShipmentInvoiceRow({
  card,
  onCollect,
}: {
  card: ShipmentInvoiceBoardCard
  onCollect: (invoice: ClientInvoice) => void
}) {
  const summary = summarizeBoardCard(card)
  const clientLabel = formatFinancePartyName(card.client)
  const txn = card.transaction_number?.trim() || `#${card.shipment_id}`
  const badge = phasePresentation(summary.phase)

  return (
    <tr className="table-row">
      <td className="table-cell">
        <Link
          to={`/shipments/${card.shipment_id}`}
          className="font-mono text-sm font-semibold text-navy-800 hover:underline"
          dir="ltr"
        >
          {txn}
        </Link>
        <p className="mt-0.5 text-sm text-slate-600">{clientLabel}</p>
      </td>
      <td className="table-cell text-sm text-slate-600">{summary.includes.join(' · ')}</td>
      <td className="table-cell">
        <StatusBadge variant={badge.variant} label={badge.label} />
        {summary.phase === 'waiting' && summary.reasons.length > 0 ? (
          <p className="mt-1 max-w-xs text-xs text-slate-500">
            {summary.reasons.map(boardReasonText).join(' · ')}
          </p>
        ) : null}
        {summary.invoice ? (
          <p className="mt-1 font-mono text-xs text-slate-500" dir="ltr">
            {summary.invoice.invoice_number}
          </p>
        ) : null}
      </td>
      <td className="table-cell whitespace-nowrap" dir="ltr">
        {formatInvoiceMoney(summary.total, summary.currency)}
      </td>
      <td className="table-cell">
        <BoardActions
          card={card}
          summary={summary}
          onCollect={onCollect}
        />
      </td>
    </tr>
  )
}

function ShipmentInvoiceCard({
  card,
  onCollect,
}: {
  card: ShipmentInvoiceBoardCard
  onCollect: (invoice: ClientInvoice) => void
}) {
  const summary = summarizeBoardCard(card)
  const clientLabel = formatFinancePartyName(card.client)
  const txn = card.transaction_number?.trim() || `#${card.shipment_id}`
  const badge = phasePresentation(summary.phase)

  return (
    <article className="card space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            to={`/shipments/${card.shipment_id}`}
            className="font-mono text-base font-semibold text-navy-800"
            dir="ltr"
          >
            {txn}
          </Link>
          <p className="mt-0.5 text-sm text-slate-600">{clientLabel}</p>
        </div>
        <StatusBadge variant={badge.variant} label={badge.label} />
      </div>
      <p className="text-sm text-slate-600">{summary.includes.join(' · ')}</p>
      {summary.phase === 'waiting' && summary.reasons.length > 0 ? (
        <p className="text-xs text-amber-800">{summary.reasons.map(boardReasonText).join(' · ')}</p>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium text-slate-900" dir="ltr">
          {formatInvoiceMoney(summary.total, summary.currency)}
        </p>
        <BoardActions
          card={card}
          summary={summary}
          onCollect={onCollect}
        />
      </div>
    </article>
  )
}

function BoardActions({
  card,
  summary,
  onCollect,
}: {
  card: ShipmentInvoiceBoardCard
  summary: ShipmentInvoiceBoardSummary
  onCollect: (invoice: ClientInvoice) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {summary.canIssue ? (
        <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
          <Link to={`/finance/invoicing/${card.shipment_id}/review`} className="btn-primary btn-sm">
            {t('مراجعة وإصدار')}
          </Link>
        </Can>
      ) : null}

      {summary.invoice ? (
        <>
          <Can permission={CLIENT_INVOICE_PERMISSIONS.show}>
            <Link to={`/finance/invoices/${summary.invoice.id}`} className="btn-secondary btn-sm">
              <Eye className="h-3.5 w-3.5" />
              {t('عرض')}
            </Link>
          </Can>
          <ViewClientInvoiceButton invoice={summary.invoice} className="btn-sm" />
          <Can permission={CLIENT_INVOICE_PERMISSIONS.collect}>
            {summary.phase === 'issued' || summary.phase === 'partial' ? (
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => onCollect(summary.invoice!)}
              >
                {t('تحصيل')}
              </button>
            ) : null}
          </Can>
        </>
      ) : null}

      {summary.phase === 'waiting' ? (
        <span className="text-xs text-slate-400">{t('بانتظار التسليم للحسابات')}</span>
      ) : null}

      <CloseShipmentForFinanceButton
        shipmentId={card.shipment_id}
        currentStage={card.current_stage}
      />
    </div>
  )
}
