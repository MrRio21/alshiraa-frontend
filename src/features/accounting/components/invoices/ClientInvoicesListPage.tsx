import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CircleDollarSign, Eye, FileText, Hourglass, Plus, Printer, ReceiptText } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/select-field'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import {
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import {
  TransportFilterField,
  TransportListFilters,
} from '@/features/transport/components/shared/TransportListFilters'
import { t } from '@/i18n/t'
import { CLIENT_INVOICES_STORE } from '../../constants/permissions'
import { useClientInvoices } from '../../hooks/useClientInvoices'
import type { ClientInvoiceStatus } from '../../types/clientInvoice.type'
import { printClientInvoice } from '../vouchers/printPdf'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge, type DocStatusTone } from '../shared/DocStatusBadge'
import { SummaryCards, type SummaryCardItem } from '../shared/SummaryCards'
import { ReadyToInvoiceTab } from './ReadyToInvoiceTab'

const PAYMENT_LABELS = { get unpaid() { return t('غير محصّلة') }, get partial() { return t('محصّلة جزئياً') }, get paid() { return t('محصّلة') } } as const
const PAYMENT_TONES: Record<keyof typeof PAYMENT_LABELS, DocStatusTone> = { unpaid: 'pending', partial: 'done', paid: 'active' }

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'
const CARD_AMOUNT = 'text-base sm:text-lg'

type InvoicesTab = 'issued' | 'ready'

/** Client invoices: the issued ones, and the shipments ready to invoice (?tab=ready). */
export function ClientInvoicesListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canIssue = hasPermission(CLIENT_INVOICES_STORE)
  const [params, setParams] = useSearchParams()
  const tab: InvoicesTab = canIssue && params.get('tab') === 'ready' ? 'ready' : 'issued'
  const tabs: { key: InvoicesTab; label: string }[] = [
    { key: 'issued', label: t('الفواتير المصدرة') },
    ...(canIssue ? [{ key: 'ready' as const, label: t('جاهزة للفوترة') }] : []),
  ]

  return (
    <TransportListPageLayout contentClassName="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('فواتير العملاء')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t('فاتورة لكل شحنة؛ التعديل بإشعار تخفيض أو إضافة فقط')}</p>
        </div>
        {canIssue ? (
          <Button onClick={() => navigate('/accounting/client-invoices/new')}>
            <Plus className="ms-1 h-4 w-4" />
            {t('فاتورة جديدة')}
          </Button>
        ) : null}
      </div>

      {tabs.length > 1 ? (
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="tablist" aria-label={t('فواتير العملاء')}>
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                tab === item.key ? 'bg-white text-navy-800 shadow-sm' : 'text-slate-500 hover:text-slate-800',
              )}
              onClick={() => setParams(item.key === 'issued' ? {} : { tab: item.key }, { replace: true })}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      {tab === 'ready' ? <ReadyToInvoiceTab /> : <IssuedInvoicesTab />}
    </TransportListPageLayout>
  )
}

/** Issued client invoices, newest first, with a summary of the filtered ones. */
function IssuedInvoicesTab() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ClientInvoiceStatus | ''>('')
  const { data, isLoading, error } = useClientInvoices({ page, per_page: 15, search: search || undefined, status: status || undefined })
  const invoices = getPaginatedItems(data)
  const cols = 8
  const summary = data?.summary ?? null
  const summaryCards: SummaryCardItem[] = summary
    ? [
        { key: 'balance', label: t('إجمالي الفواتير'), value: <AmountText value={summary.balance_total} className={CARD_AMOUNT} />, hint: t('المصدرة بعد الإشعارات'), icon: ReceiptText, tone: 'bg-navy-50 text-navy-700' },
        { key: 'collected', label: t('المحصّل'), value: <AmountText value={summary.collected} className={CARD_AMOUNT} />, icon: CircleDollarSign, tone: 'bg-emerald-50 text-emerald-600' },
        { key: 'remaining', label: t('المتبقي على العملاء'), value: <AmountText value={summary.remaining} className={CARD_AMOUNT} />, icon: Hourglass, tone: 'bg-amber-50 text-amber-600' },
        { key: 'count', label: t('عدد الفواتير المصدرة'), value: summary.issued_count.toLocaleString('en-US'), icon: FileText, tone: 'bg-slate-100 text-slate-600' },
      ]
    : []

  return (
    <div className="space-y-3">

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث برقم الفاتورة أو الشحنة أو اسم العميل...')}
        panelId="client-invoices-filters"
      >
        <TransportFilterField label={t('الحالة')}>
          <SelectField
            size="sm"
            aria-label={t('الحالة')}
            className="lg:w-40"
            placeholder={t('الكل')}
            options={[
              { value: 'issued', label: t('مصدرة') },
              { value: 'cancelled', label: t('ملغاة') },
            ]}
            value={status}
            onChange={(next) => {
              setStatus((next ?? '') as ClientInvoiceStatus | '')
              setPage(1)
            }}
          />
        </TransportFilterField>
      </TransportListFilters>

      <SummaryCards items={summaryCards} loading={isLoading && !data} />

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل فواتير العملاء')}</p> : null}

      <RegisterTable
        tableClassName={hideCols({ 3: 'lg', 4: 'xl' })}
        columns={[
          { key: 'number', label: t('الرقم / التاريخ') },
          { key: 'client', label: t('العميل') },
          { key: 'shipment', label: t('الشحنة') },
          { key: 'total', label: t('الإجمالي') },
          { key: 'balance', label: t('بعد الإشعارات') },
          { key: 'payment', label: t('التحصيل') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && invoices.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={cols} />
        ) : invoices.length === 0 ? (
          <EmptyState title={t('لا توجد فواتير عملاء')} description={t('اختر عميلاً وشحنة وأصدر فاتورتها')} icon={FileText} colSpan={cols} />
        ) : (
          invoices.map((invoice) => {
            const cancelled = invoice.status === 'cancelled'
            return (
              <RegisterRow key={invoice.id} className={cn(cancelled && 'opacity-70')}>
                <RegisterCell>
                  <Link
                    to={`/accounting/client-invoices/${invoice.id}`}
                    className={cn('font-mono font-semibold hover:underline', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}
                  >
                    {invoice.number}
                  </Link>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">{formatDate(invoice.invoice_date)}</span>
                </RegisterCell>
                <RegisterCell>{invoice.client ? localizedName(invoice.client) : '—'}</RegisterCell>
                <RegisterCell>
                  <span className="font-mono text-xs">{invoice.shipment?.transaction_number ?? '—'}</span>
                </RegisterCell>
                <RegisterCell>
                  <AmountText value={invoice.total} muted={cancelled} className="font-medium text-slate-500" />
                </RegisterCell>
                <RegisterCell>
                  <AmountText value={invoice.balance_total} muted={cancelled} className={cn(!cancelled && invoice.balance_total !== invoice.total && 'text-amber-700')} />
                </RegisterCell>
                <RegisterCell>
                  {!cancelled && invoice.payment_status ? (
                    <div className="space-y-0.5">
                      <DocStatusBadge tone={PAYMENT_TONES[invoice.payment_status]} label={PAYMENT_LABELS[invoice.payment_status]} />
                      {invoice.payment_status === 'partial' && invoice.remaining_amount !== null ? (
                        <span className="block text-[11px] text-slate-500">
                          {t('المتبقي')} <AmountText value={invoice.remaining_amount} size="sm" className="font-medium text-slate-600" />
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    '—'
                  )}
                </RegisterCell>
                <RegisterCell>
                  <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغاة') : t('مصدرة')} />
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    <Link
                      to={`/accounting/client-invoices/${invoice.id}`}
                      className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                      aria-label={`${t('عرض')} ${invoice.number}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                    {!invoice.is_opening ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-800')}
                        onClick={() => void printClientInvoice(invoice.id)}
                        aria-label={`${t('طباعة')} ${invoice.number}`}
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>
    </div>
  )
}
