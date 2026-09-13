import { Fragment, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, FileText, Search, X } from 'lucide-react'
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
import { useShipmentInvoiceBoard } from '../hooks/useClientInvoices'
import {
  formatFinancePartyName,
  formatInvoiceMoney,
} from '../utils/clientInvoiceDisplay'
import { CollectInvoiceDialog } from './CollectInvoiceDialog'
import { FinanceQueryError } from './FinanceQueryError'
import { IssueClientInvoiceDialog } from './IssueClientInvoiceDialog'
import { IssueCombinedInvoiceDialog } from './IssueCombinedInvoiceDialog'
import { IssueTransportInvoiceDialog } from './IssueTransportInvoiceDialog'
import { ViewClientInvoiceButton } from './ViewClientInvoiceButton'
import type {
  ClientInvoice,
  ClientInvoiceSource,
  ClientInvoiceStatus,
  ShipmentInvoiceBoardCard,
  ShipmentInvoiceBoardOpportunity,
  ShipmentInvoiceBoardParams,
  ShipmentInvoiceBoardReason,
  ShipmentInvoiceBoardStatusFilter,
} from '../types/clientInvoice.type'
import type { TransportOrder } from '@/features/transport/types/transportOrder.type'
import { t } from '@/i18n/t'

type StatusFilter = '' | ShipmentInvoiceBoardStatusFilter

type LineKind = 'clearance' | 'transport' | 'yard'

type LinePhase = 'ready' | 'not_ready' | 'invoiced'

interface BoardLine {
  key: string
  kind: LineKind
  label: string
  detail?: string | null
  phase: LinePhase
  total?: string | number | null
  reasons?: ShipmentInvoiceBoardReason[]
  opportunity?: ShipmentInvoiceBoardOpportunity
  invoices: ClientInvoice[]
}

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: '', label: 'الكل' },
  { value: 'ready_to_issue', label: 'جاهز للإصدار' },
  { value: 'not_ready_to_issue', label: 'غير جاهز' },
  { value: 'issued', label: 'فواتير صادرة' },
  { value: 'partially_paid', label: 'مسددة جزئياً' },
  { value: 'paid', label: 'مسددة' },
  { value: 'cancelled', label: 'ملغاة' },
]

const KIND_LABELS: Record<LineKind, string> = {
  clearance: 'تخليص',
  transport: 'نقل',
  yard: 'ساحة',
}

function sourceLabel(source: string | null | undefined): string {
  if (!source) return '—'
  return t(CLIENT_INVOICE_SOURCE_LABELS[source as ClientInvoiceSource]) ?? source
}

function flattenInvoices(card: ShipmentInvoiceBoardCard): ClientInvoice[] {
  const keys: Array<keyof ShipmentInvoiceBoardCard['invoices']> = [
    'issued',
    'partially_paid',
    'paid',
    'cancelled',
  ]
  const rows: ClientInvoice[] = []
  for (const key of keys) {
    rows.push(...(card.invoices?.[key] ?? []))
  }
  return rows
}

function phaseBadge(phase: LinePhase, invoiceStatus?: string | null) {
  if (phase === 'ready') {
    return { variant: 'success' as const, label: t('جاهز للإصدار') }
  }
  if (phase === 'not_ready') {
    return { variant: 'warning' as const, label: t('غير جاهز') }
  }
  return {
    variant: getClientInvoiceStatusVariant(invoiceStatus),
    label: getClientInvoiceStatusLabel(invoiceStatus),
  }
}

/** Build child lines: clearance (if any), each transport, each yard. */
function buildBoardLines(card: ShipmentInvoiceBoardCard): BoardLine[] {
  const ready = card.ready_to_issue ?? []
  const notReady = card.not_ready_to_issue ?? []
  const invoices = flattenInvoices(card)
  const lines: BoardLine[] = []

  const clearanceInvoices = invoices.filter(
    (inv) => inv.source === 'clearance' || inv.source === 'combined'
  )
  const clearanceReady = ready.find((o) => o.source === 'clearance')
  const clearanceBlocked = notReady.find((o) => o.source === 'clearance')

  if (clearanceInvoices.length > 0 || clearanceReady || clearanceBlocked) {
    const opp = clearanceReady ?? clearanceBlocked
    lines.push({
      key: `clearance-${card.shipment_id}`,
      kind: 'clearance',
      label: t(KIND_LABELS.clearance),
      detail: clearanceInvoices.some((i) => i.source === 'combined') ? t('مجمّعة') : null,
      phase: clearanceInvoices.length > 0 ? 'invoiced' : clearanceReady ? 'ready' : 'not_ready',
      total: clearanceInvoices[0]?.total ?? opp?.total,
      reasons: clearanceBlocked?.reasons,
      opportunity: clearanceReady,
      invoices: clearanceInvoices,
    })
  }

  const transportIds = new Set<number>()
  for (const opp of [...ready, ...notReady]) {
    if (opp.source === 'transport' && opp.transport_order_id) {
      transportIds.add(opp.transport_order_id)
    }
  }
  for (const inv of invoices) {
    if (inv.source === 'transport' && inv.transport_order_id) {
      transportIds.add(inv.transport_order_id)
    }
  }

  for (const orderId of transportIds) {
    const orderInvoices = invoices.filter(
      (inv) => inv.source === 'transport' && inv.transport_order_id === orderId
    )
    const readyOpp = ready.find(
      (o) => o.source === 'transport' && o.transport_order_id === orderId
    )
    const blockedOpp = notReady.find(
      (o) => o.source === 'transport' && o.transport_order_id === orderId
    )
    const opp = readyOpp ?? blockedOpp
    lines.push({
      key: `transport-${orderId}`,
      kind: 'transport',
      label: t(KIND_LABELS.transport),
      detail: opp?.order_number ?? orderInvoices[0]?.invoice_number ?? `#${orderId}`,
      phase: orderInvoices.length > 0 ? 'invoiced' : readyOpp ? 'ready' : 'not_ready',
      total: orderInvoices[0]?.total ?? opp?.total,
      reasons: blockedOpp?.reasons,
      opportunity: readyOpp,
      invoices: orderInvoices,
    })
  }

  const yardIds = new Set<number>()
  for (const opp of [...ready, ...notReady]) {
    if (opp.source === 'yard' && opp.yard_exit_id) {
      yardIds.add(opp.yard_exit_id)
    }
  }
  for (const inv of invoices) {
    if (inv.source === 'yard' && inv.yard_exit_id) {
      yardIds.add(inv.yard_exit_id)
    }
  }

  for (const yardId of yardIds) {
    const yardInvoices = invoices.filter(
      (inv) => inv.source === 'yard' && inv.yard_exit_id === yardId
    )
    const readyOpp = ready.find((o) => o.source === 'yard' && o.yard_exit_id === yardId)
    const blockedOpp = notReady.find((o) => o.source === 'yard' && o.yard_exit_id === yardId)
    const opp = readyOpp ?? blockedOpp
    lines.push({
      key: `yard-${yardId}`,
      kind: 'yard',
      label: t(KIND_LABELS.yard),
      detail: `#${yardId}`,
      phase: yardInvoices.length > 0 ? 'invoiced' : readyOpp ? 'ready' : 'not_ready',
      total: yardInvoices[0]?.total ?? opp?.total,
      reasons: blockedOpp?.reasons,
      opportunity: readyOpp,
      invoices: yardInvoices,
    })
  }

  return lines
}

export function ShipmentInvoicingBoardPage() {
  const [page, setPage] = useState(1)
  const [transactionNumber, setTransactionNumber] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [status, setStatus] = useState<StatusFilter>('')
  const debouncedTxn = useDebouncedValue(transactionNumber, 400)

  const [collectTarget, setCollectTarget] = useState<ClientInvoice | null>(null)
  const [combinedTarget, setCombinedTarget] = useState<{
    shipmentId: number
    txn: string
    clientLabel: string
    includeClearance: boolean
    includeTransport: boolean
    includeYard: boolean
    transportOrderId: number | null
    yardExitId: number | null
  } | null>(null)
  const [yardTarget, setYardTarget] = useState<{
    yardExitId: number
    label: string
    clientLabel: string
  } | null>(null)
  const [transportTarget, setTransportTarget] = useState<{
    order: Pick<TransportOrder, 'id' | 'order_number'>
    clientLabel: string
  } | null>(null)

  const params = useMemo((): ShipmentInvoiceBoardParams => {
    const next: ShipmentInvoiceBoardParams = { page, per_page: 20 }
    if (debouncedTxn.trim()) next.transaction_number = debouncedTxn.trim()
    if (clientId != null) next.client_id = clientId
    if (status) next.status = status
    return next
  }, [page, debouncedTxn, clientId, status])

  const { data, isLoading, isError, error, refetch } = useShipmentInvoiceBoard(params)
  const cards = getPaginatedItems(data)
  const hasFilters = Boolean(debouncedTxn.trim() || clientId || status)

  const resetFilters = () => {
    setTransactionNumber('')
    setClientId(null)
    setStatus('')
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
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <FileText className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('فوترة الشحنات')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              
              {t('كل شحنة كصف رئيسي، وداخلها التخليص والنقل والساحة بحالتها')}
            </p>
          </div>
        </div>
        <Can permission={CLIENT_INVOICE_PERMISSIONS.index}>
          <Link to="/finance/invoices" className="btn-secondary btn-sm">
            
            {t('سجل الفواتير')}
          </Link>
        </Can>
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
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </select>
          </div>
        </div>
        {hasFilters ? (
          <button type="button" className="btn-secondary btn-sm" onClick={resetFilters}>
            <X className="h-4 w-4" />
            
            {t('إعادة ضبط الفلاتر')}
          </button>
        ) : null}
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 2: 'lg' })}`}>
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('البند')}</th>
                <th className="table-cell">{t('التفاصيل')}</th>
                <th className="table-cell">{t('الحالة')}</th>
                <th className="table-cell">{t('المبلغ')}</th>
                <th className="table-cell">{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={5} />
              ) : cards.length === 0 ? (
                <EmptyState
                  title={t('لا توجد شحنات')}
                  description={
                    hasFilters
                      ? t('لا توجد نتائج تطابق عوامل التصفية')
                      : t('لا توجد شحنات بفرص فوترة أو فواتير حالياً')
                  }
                />
              ) : (
                cards.map((card) => (
                  <ShipmentGroup
                    key={card.shipment_id}
                    card={card}
                    onCollect={setCollectTarget}
                    onCombined={setCombinedTarget}
                    onYard={setYardTarget}
                    onTransport={setTransportTarget}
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

      <IssueCombinedInvoiceDialog
        shipmentId={combinedTarget?.shipmentId ?? null}
        contextLabel={combinedTarget?.txn ?? ''}
        clientLabel={combinedTarget?.clientLabel}
        open={combinedTarget != null}
        onOpenChange={(open) => {
          if (!open) setCombinedTarget(null)
        }}
        defaultIncludeClearance={combinedTarget?.includeClearance ?? true}
        defaultIncludeTransport={combinedTarget?.includeTransport ?? true}
        defaultIncludeYard={combinedTarget?.includeYard ?? false}
        transportOrderId={combinedTarget?.transportOrderId ?? null}
        yardExitId={combinedTarget?.yardExitId ?? null}
        onIssued={() => refetch()}
      />

      <IssueClientInvoiceDialog
        kind="yard"
        yardExitId={yardTarget?.yardExitId}
        contextLabel={yardTarget?.label ?? ''}
        clientLabel={yardTarget?.clientLabel}
        open={yardTarget != null}
        onOpenChange={(open) => {
          if (!open) setYardTarget(null)
        }}
        onIssued={() => refetch()}
      />

      <IssueTransportInvoiceDialog
        order={(transportTarget?.order as TransportOrder | null) ?? null}
        clientLabel={transportTarget?.clientLabel ?? ''}
        open={transportTarget != null}
        onOpenChange={(open) => {
          if (!open) setTransportTarget(null)
        }}
        onIssued={() => refetch()}
      />
    </div>
  )
}

function ShipmentGroup({
  card,
  onCollect,
  onCombined,
  onYard,
  onTransport,
}: {
  card: ShipmentInvoiceBoardCard
  onCollect: (invoice: ClientInvoice) => void
  onCombined: (target: {
    shipmentId: number
    txn: string
    clientLabel: string
    includeClearance: boolean
    includeTransport: boolean
    includeYard: boolean
    transportOrderId: number | null
    yardExitId: number | null
  }) => void
  onYard: (target: { yardExitId: number; label: string; clientLabel: string }) => void
  onTransport: (target: {
    order: Pick<TransportOrder, 'id' | 'order_number'>
    clientLabel: string
  }) => void
}) {
  const clientLabel = formatFinancePartyName(card.client)
  const txn = card.transaction_number?.trim() || `شحنة #${card.shipment_id}`
  const lines = buildBoardLines(card)

  const ready = card.ready_to_issue ?? []
  const hasClearanceReady = ready.some((o) => o.source === 'clearance')
  const transportReady = ready.find((o) => o.source === 'transport')
  const yardReady = ready.find((o) => o.source === 'yard')
  const canCombined = hasClearanceReady && transportReady != null

  return (
    <Fragment>
      <tr className="table-row bg-slate-50">
        <td className="table-cell" colSpan={3}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-mono text-sm font-semibold text-slate-800" dir="ltr">
              {txn}
            </span>
            <span className="text-sm text-slate-600">{clientLabel}</span>
            <span className="text-xs text-slate-400">
              {lines.length}  {t('بند')}{lines.length !== 1 ? t('ات') : ''}
            </span>
          </div>
        </td>
        <td className="table-cell text-slate-400">—</td>
        <td className="table-cell">
          <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
            {canCombined ? (
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() =>
                  onCombined({
                    shipmentId: card.shipment_id,
                    txn,
                    clientLabel,
                    includeClearance: true,
                    includeTransport: true,
                    includeYard: Boolean(yardReady),
                    transportOrderId: transportReady?.transport_order_id ?? null,
                    yardExitId: yardReady?.yard_exit_id ?? null,
                  })
                }
              >
                
                {t('فاتورة مجمّعة')}
              </button>
            ) : null}
          </Can>
        </td>
      </tr>

      {lines.length === 0 ? (
        <tr className="table-row">
          <td className="table-cell text-slate-400" colSpan={5}>
            <span className="pe-6 text-sm">{t('لا توجد بنود فوترة لهذه الشحنة')}</span>
          </td>
        </tr>
      ) : (
        lines.map((line) => (
          <LineRow
            key={line.key}
            line={line}
            shipmentId={card.shipment_id}
            clientLabel={clientLabel}
            txn={txn}
            onCollect={onCollect}
            onYard={onYard}
            onTransport={onTransport}
          />
        ))
      )}
    </Fragment>
  )
}

function LineRow({
  line,
  shipmentId,
  clientLabel,
  txn,
  onCollect,
  onYard,
  onTransport,
}: {
  line: BoardLine
  shipmentId: number
  clientLabel: string
  txn: string
  onCollect: (invoice: ClientInvoice) => void
  onYard: (target: { yardExitId: number; label: string; clientLabel: string }) => void
  onTransport: (target: {
    order: Pick<TransportOrder, 'id' | 'order_number'>
    clientLabel: string
  }) => void
}) {
  const primaryInvoice = line.invoices[0]
  const badge = phaseBadge(line.phase, primaryInvoice?.status as ClientInvoiceStatus | null)
  const opp = line.opportunity

  return (
    <tr className="table-row">
      <td className="table-cell">
        <div className="pe-4 sm:pe-8">
          <span className="text-sm font-medium text-slate-800">{t(line.label)}</span>
          {line.detail ? (
            <span className="mt-0.5 block font-mono text-xs text-slate-500" dir="ltr">
              {line.detail}
            </span>
          ) : null}
        </div>
      </td>
      <td className="table-cell text-sm text-slate-600">
        {line.phase === 'not_ready' && (line.reasons?.length ?? 0) > 0 ? (
          <span className="text-xs text-slate-500">
            {line.reasons!.map((r) => r.message || r.code).join(' · ')}
          </span>
        ) : primaryInvoice ? (
          <span className="font-mono text-sm" dir="ltr">
            {primaryInvoice.invoice_number}
            {primaryInvoice.source && primaryInvoice.source !== line.kind
              ? ` · ${sourceLabel(primaryInvoice.source)}`
              : ''}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>
      <td className="table-cell">
        <StatusBadge variant={badge.variant} label={t(badge.label)} />
      </td>
      <td className="table-cell" dir="ltr">
        {formatInvoiceMoney(line.total, primaryInvoice?.currency_code)}
      </td>
      <td className="table-cell">
        <div className="flex flex-wrap items-center gap-2">
          {line.phase === 'ready' && line.kind === 'clearance' ? (
            <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
              <Link
                to={`/finance/clearance-invoices/issue/${shipmentId}`}
                className="btn-primary btn-sm"
              >
                
                {t('إصدار')}
              </Link>
            </Can>
          ) : null}

          {line.phase === 'ready' && line.kind === 'transport' && opp?.transport_order_id ? (
            <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() =>
                  onTransport({
                    order: {
                      id: opp.transport_order_id!,
                      order_number: opp.order_number ?? String(opp.transport_order_id),
                    },
                    clientLabel,
                  })
                }
              >
                
                {t('إصدار')}
              </button>
              <Link
                to={`/finance/transport-invoices/${opp.transport_order_id}`}
                className="btn-secondary btn-sm"
              >
                
                {t('تفاصيل')}
              </Link>
            </Can>
          ) : null}

          {line.phase === 'ready' && line.kind === 'yard' && opp?.yard_exit_id ? (
            <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() =>
                  onYard({
                    yardExitId: opp.yard_exit_id!,
                    label: `${txn} · ساحة #${opp.yard_exit_id}`,
                    clientLabel,
                  })
                }
              >
                
                {t('إصدار')}
              </button>
            </Can>
          ) : null}

          {line.phase === 'invoiced' && primaryInvoice
            ? line.invoices.map((invoice) => (
                <Fragment key={invoice.id}>
                  <Can permission={CLIENT_INVOICE_PERMISSIONS.show}>
                    <Link
                      to={`/finance/invoices/${invoice.id}`}
                      className="btn-secondary btn-sm"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      
                      {t('عرض')}
                    </Link>
                  </Can>
                  <ViewClientInvoiceButton invoice={invoice} className="btn-sm" />
                  <Can permission={CLIENT_INVOICE_PERMISSIONS.collect}>
                    {invoice.status === 'issued' || invoice.status === 'partially_paid' ? (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => onCollect(invoice)}
                      >
                        
                        {t('تحصيل')}
                      </button>
                    ) : null}
                  </Can>
                </Fragment>
              ))
            : null}

          {line.phase === 'not_ready' ? (
            <span className="text-xs text-slate-400">{t('بانتظار الاستعداد')}</span>
          ) : null}
        </div>
      </td>
    </tr>
  )
}
