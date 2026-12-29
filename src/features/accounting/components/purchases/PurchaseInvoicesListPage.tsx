import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Banknote, CircleDollarSign, Eye, FileText, Hourglass, Plus, Truck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/select-field'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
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
import { PURCHASE_SIDES } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { usePurchaseInvoices } from '../../hooks/usePurchaseInvoices'
import type { PartyType } from '../../types/serviceExpense.type'
import { YardFilterField, YardName } from '../yard-accounts/YardFields'
import { useSideYardFilter } from '../../hooks/useYardAccounting'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge, type DocStatusTone } from '../shared/DocStatusBadge'
import { SummaryCards, type SummaryCardItem } from '../shared/SummaryCards'

const PAYMENT_STATUS_LABELS = { get unpaid() { return t('غير مدفوعة') }, get partial() { return t('مدفوعة جزئياً') }, get paid() { return t('مدفوعة') } } as const
const PAYMENT_STATUS_TONES: Record<keyof typeof PAYMENT_STATUS_LABELS, DocStatusTone> = { unpaid: 'pending', partial: 'done', paid: 'active' }
const CARD_AMOUNT = 'text-base sm:text-lg'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

/** Purchase invoices from carriers and general suppliers, newest first. */
export function PurchaseInvoicesListPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const yards = side === 'yards'
  const { path, store } = PURCHASE_SIDES[side]
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [partyType, setPartyType] = useState<PartyType | ''>('')
  const yard = useSideYardFilter(side)
  const { data, isLoading: listLoading, error } = usePurchaseInvoices({ page, per_page: 15, search: search || undefined, party_type: partyType || undefined, yard_id: yard.yardId }, side, yard.ready)
  const isLoading = listLoading || !yard.ready
  const invoices = getPaginatedItems(data)
  const cols = 8
  const summary = data?.summary ?? null
  const summaryCards: SummaryCardItem[] = summary
    ? [
        { key: 'balance', label: t('إجمالي المشتريات'), value: <AmountText value={summary.balance_total} className={CARD_AMOUNT} />, hint: t('النشطة بعد الإشعارات'), icon: Banknote, tone: 'bg-navy-50 text-navy-700' },
        { key: 'paid', label: t('المدفوع'), value: <AmountText value={summary.paid} className={CARD_AMOUNT} />, icon: CircleDollarSign, tone: 'bg-emerald-50 text-emerald-600' },
        { key: 'remaining', label: yards ? t('المستحق للموردين') : t('المستحق للموردين والناقلين'), value: <AmountText value={summary.remaining} className={CARD_AMOUNT} />, icon: Hourglass, tone: 'bg-amber-50 text-amber-600' },
        { key: 'count', label: t('عدد الفواتير النشطة'), value: summary.active_count.toLocaleString('en-US'), icon: FileText, tone: 'bg-slate-100 text-slate-600' },
      ]
    : []

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{yards ? t('فواتير موردي الساحات') : t('فواتير المشتريات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {yards ? t('مشتريات الساحات من الموردين، آجلة أو مدفوعة فوراً') : t('فواتير الناقلين والموردين العموميين')} — {getTotalCount(data)} {t('فاتورة')}
          </p>
        </div>
        {hasPermission(store) && yards ? (
          <Button onClick={() => navigate(`${path}/new`)}>
            <Plus className="ms-1 h-4 w-4" />
            {t('فاتورة مورد جديدة')}
          </Button>
        ) : hasPermission(store) ? (
          <div className="flex gap-2">
            <Button onClick={() => navigate('/accounting/purchase-invoices/new?party=carrier')}>
              <Truck className="ms-1 h-4 w-4" />
              {t('فاتورة ناقل')}
            </Button>
            <Button variant="outline" onClick={() => navigate('/accounting/purchase-invoices/new?party=supplier')}>
              <Plus className="ms-1 h-4 w-4" />
              {t('فاتورة مورد عمومي')}
            </Button>
          </div>
        ) : null}
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث برقم الفاتورة أو فاتورة المورد أو اسم الجهة...')}
        panelId="purchase-invoices-filters"
      >
        {yards ? (
          <YardFilterField filter={yard} onChange={() => setPage(1)} />
        ) : (
        <TransportFilterField label={t('الجهة')}>
          <SelectField
            size="sm"
            aria-label={t('الجهة')}
            className="lg:w-40"
            placeholder={t('الكل')}
            options={[
              { value: 'carrier', label: t('ناقل') },
              { value: 'supplier', label: t('مورد عمومي') },
            ]}
            value={partyType}
            onChange={(next) => {
              setPartyType((next ?? '') as PartyType | '')
              setPage(1)
            }}
          />
        </TransportFilterField>
        )}
      </TransportListFilters>

      <SummaryCards items={summaryCards} loading={isLoading && !data} />

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل فواتير المشتريات')}</p> : null}

      <RegisterTable
        tableClassName={hideCols({ 3: 'xl', 4: 'lg' })}
        columns={[
          { key: 'number', label: t('الرقم / التاريخ') },
          { key: 'party', label: t('الجهة') },
          { key: 'lines', label: t('البنود') },
          { key: 'method', label: t('الدفع') },
          { key: 'total', label: t('الإجمالي') },
          { key: 'settlement', label: t('السداد') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && invoices.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={cols} />
        ) : invoices.length === 0 ? (
          <EmptyState title={t('لا توجد فواتير مشتريات')} description={yards ? t('سجّل أول فاتورة مورد للساحة') : t('سجّل فاتورة ناقل أو مورد عمومي')} icon={FileText} colSpan={cols} />
        ) : (
          invoices.map((invoice) => {
            const cancelled = invoice.status === 'cancelled'
            return (
              <RegisterRow key={invoice.id} className={cn(cancelled && 'opacity-70')}>
                <RegisterCell>
                  <span className={cn('inline-flex items-center gap-1.5 font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>
                    {invoice.party_type === 'carrier' ? <Truck className="h-4 w-4 text-sky-600" aria-hidden /> : <FileText className="h-4 w-4 text-amber-600" aria-hidden />}
                    <Link to={`${path}/${invoice.id}`} className="hover:underline">{invoice.number}</Link>
                  </span>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">
                    {formatDate(invoice.invoice_date)}
                    {invoice.supplier_invoice_number ? <span className="ms-1.5 text-slate-400">· {invoice.supplier_invoice_number}</span> : null}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  {invoice.party ? localizedName(invoice.party) : '—'}
                  {yards ? <YardName yard={invoice.yard} /> : <span className="block text-xs text-slate-500">{invoice.party_type === 'carrier' ? t('ناقل') : t('مورد عمومي')}</span>}
                </RegisterCell>
                <RegisterCell>{invoice.lines_count ?? '—'}</RegisterCell>
                <RegisterCell>
                  <span className={cn('inline-block max-w-[11rem] truncate rounded-md px-2 py-0.5 text-[11px] font-medium', invoice.payment_method === 'credit' ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700')}>
                    {invoice.payment_method === 'credit' ? t('آجل') : invoice.cash_account ? localizedName(invoice.cash_account) : t('نقداً')}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  <AmountText value={invoice.balance_total} muted={cancelled} />
                </RegisterCell>
                <RegisterCell>
                  {cancelled ? (
                    '—'
                  ) : (
                    <div className="space-y-0.5">
                      <DocStatusBadge tone={PAYMENT_STATUS_TONES[invoice.payment_status]} label={PAYMENT_STATUS_LABELS[invoice.payment_status]} />
                      {invoice.payment_status === 'partial' && invoice.remaining_amount !== null ? (
                        <span className="block text-[11px] text-slate-500">
                          {t('المتبقي')} <AmountText value={invoice.remaining_amount} size="sm" className="font-medium text-slate-600" />
                        </span>
                      ) : null}
                    </div>
                  )}
                </RegisterCell>
                <RegisterCell>
                  <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغاة') : t('نشطة')} />
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    <Link
                      to={`${path}/${invoice.id}`}
                      className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                      aria-label={`${t('عرض')} ${invoice.number}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                  </div>
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>
    </TransportListPageLayout>
  )
}
