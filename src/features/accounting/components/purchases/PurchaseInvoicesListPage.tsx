import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileText, Pencil, Plus, Truck, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import {
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '@/features/transport/components/shared/TransportListFilters'
import { t } from '@/i18n/t'
import { PURCHASE_INVOICES_CANCEL, PURCHASE_INVOICES_STORE, PURCHASE_INVOICES_UPDATE } from '../../constants/permissions'
import { useCancelPurchaseInvoice, usePurchaseInvoices } from '../../hooks/usePurchaseInvoices'
import type { PartyType } from '../../types/serviceExpense.type'

const PAYMENT_STATUS_LABELS = { unpaid: t('غير مدفوعة'), partial: t('مدفوعة جزئياً'), paid: t('مدفوعة') } as const
const PAYMENT_STATUS_STYLES = { unpaid: 'bg-amber-50 text-amber-700', partial: 'bg-sky-50 text-sky-700', paid: 'bg-emerald-50 text-emerald-700' } as const

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

/** Purchase invoices from carriers and general suppliers, newest first. */
export function PurchaseInvoicesListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [partyType, setPartyType] = useState<PartyType | ''>('')
  const { data, isLoading, error } = usePurchaseInvoices({ page, per_page: 15, search: search || undefined, party_type: partyType || undefined })
  const cancel = useCancelPurchaseInvoice()
  const invoices = getPaginatedItems(data)
  const cols = 9

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('فواتير المشتريات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('فواتير الناقلين والموردين العموميين')} — {getTotalCount(data)} {t('فاتورة')}
          </p>
        </div>
        {hasPermission(PURCHASE_INVOICES_STORE) ? (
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
        <TransportFilterField label={t('الجهة')}>
          <select
            aria-label={t('الجهة')}
            className={TRANSPORT_FILTER_CONTROL}
            value={partyType}
            onChange={(event) => {
              setPartyType(event.target.value as PartyType | '')
              setPage(1)
            }}
          >
            <option value="">{t('الكل')}</option>
            <option value="carrier">{t('ناقل')}</option>
            <option value="supplier">{t('مورد عمومي')}</option>
          </select>
        </TransportFilterField>
      </TransportListFilters>

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل فواتير المشتريات')}</p> : null}

      <RegisterTable
        columns={[
          { key: 'number', label: t('الرقم') },
          { key: 'date', label: t('التاريخ') },
          { key: 'party', label: t('الجهة') },
          { key: 'lines', label: t('البنود') },
          { key: 'payment', label: t('الدفع') },
          { key: 'total', label: t('الإجمالي') },
          { key: 'payment', label: t('السداد') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && invoices.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={cols} />
        ) : invoices.length === 0 ? (
          <EmptyState title={t('لا توجد فواتير مشتريات')} description={t('سجّل فاتورة ناقل أو مورد عمومي')} icon={FileText} colSpan={cols} />
        ) : (
          invoices.map((invoice) => {
            const cancelled = invoice.status === 'cancelled'
            return (
              <RegisterRow key={invoice.id}>
                <RegisterCell>
                  <span className={cn('inline-flex items-center gap-1.5 font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>
                    {invoice.party_type === 'carrier' ? <Truck className="h-4 w-4 text-sky-600" aria-hidden /> : <FileText className="h-4 w-4 text-amber-600" aria-hidden />}
                    {invoice.number}
                  </span>
                  {invoice.supplier_invoice_number ? <span className="block text-xs text-slate-500">{invoice.supplier_invoice_number}</span> : null}
                </RegisterCell>
                <RegisterCell>
                  <span className="text-xs text-slate-600">{invoice.invoice_date}</span>
                </RegisterCell>
                <RegisterCell>
                  {invoice.party ? localizedName(invoice.party) : '—'}
                  <span className="block text-xs text-slate-500">{invoice.party_type === 'carrier' ? t('ناقل') : t('مورد عمومي')}</span>
                </RegisterCell>
                <RegisterCell>{invoice.lines_count ?? '—'}</RegisterCell>
                <RegisterCell>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px]', invoice.payment_method === 'credit' ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700')}>
                    {invoice.payment_method === 'credit' ? t('آجل') : invoice.cash_account ? localizedName(invoice.cash_account) : t('نقداً')}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className="font-mono font-semibold">{invoice.total === null ? '—' : formatMoney(invoice.total)}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px]', PAYMENT_STATUS_STYLES[invoice.payment_status])}>
                    {PAYMENT_STATUS_LABELS[invoice.payment_status]}
                  </span>
                  {invoice.payment_status === 'partial' && invoice.remaining_amount !== null ? (
                    <span dir="ltr" className="ms-1 font-mono text-xs text-slate-500">{formatMoney(invoice.remaining_amount)}</span>
                  ) : null}
                </RegisterCell>
                <RegisterCell>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px]', cancelled ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700')}>
                    {cancelled ? t('ملغاة') : t('نشطة')}
                  </span>
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    {!cancelled && hasPermission(PURCHASE_INVOICES_UPDATE) ? (
                      <Link
                        to={`/accounting/purchase-invoices/${invoice.id}/edit`}
                        className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                        aria-label={`${t('تعديل')} ${invoice.number}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    ) : null}
                    {!cancelled && hasPermission(PURCHASE_INVOICES_CANCEL) ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
                        onClick={() => {
                          if (confirm(`${t('إلغاء الفاتورة')} ${invoice.number}؟ ${t('سيُلغى قيدها وتعود رحلاتها متاحة للفوترة.')}`)) cancel.mutate(invoice.id)
                        }}
                        aria-label={`${t('إلغاء')} ${invoice.number}`}
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    ) : null}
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
