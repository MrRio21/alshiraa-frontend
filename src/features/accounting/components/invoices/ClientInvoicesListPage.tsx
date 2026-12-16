import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, FileText, Plus, Printer } from 'lucide-react'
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
  TransportFilterField,
  TransportListFilters,
} from '@/features/transport/components/shared/TransportListFilters'
import { ACCOUNTING_FILTER_SELECT } from '../shared/filterControls'
import { t } from '@/i18n/t'
import { CLIENT_INVOICES_STORE } from '../../constants/permissions'
import { useClientInvoices } from '../../hooks/useClientInvoices'
import type { ClientInvoiceStatus } from '../../types/clientInvoice.type'
import { printClientInvoice } from '../vouchers/printPdf'

const PAYMENT_LABELS = { get unpaid() { return t('غير محصّلة') }, get partial() { return t('محصّلة جزئياً') }, get paid() { return t('محصّلة') } } as const
const PAYMENT_STYLES = { unpaid: 'bg-amber-50 text-amber-700', partial: 'bg-sky-50 text-sky-700', paid: 'bg-emerald-50 text-emerald-700' } as const

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

/** Client invoices, newest first. */
export function ClientInvoicesListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ClientInvoiceStatus | ''>('')
  const { data, isLoading, error } = useClientInvoices({ page, per_page: 15, search: search || undefined, status: status || undefined })
  const invoices = getPaginatedItems(data)
  const cols = 9

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('فواتير العملاء')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('فاتورة لكل شحنة؛ التعديل بإشعار تخفيض أو إضافة فقط')} — {getTotalCount(data)} {t('فاتورة')}
          </p>
        </div>
        {hasPermission(CLIENT_INVOICES_STORE) ? (
          <Button onClick={() => navigate('/accounting/client-invoices/new')}>
            <Plus className="ms-1 h-4 w-4" />
            {t('فاتورة جديدة')}
          </Button>
        ) : null}
      </div>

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
          <select
            aria-label={t('الحالة')}
            className={ACCOUNTING_FILTER_SELECT}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ClientInvoiceStatus | '')
              setPage(1)
            }}
          >
            <option value="">{t('الكل')}</option>
            <option value="issued">{t('مصدرة')}</option>
            <option value="cancelled">{t('ملغاة')}</option>
          </select>
        </TransportFilterField>
      </TransportListFilters>

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل فواتير العملاء')}</p> : null}

      <RegisterTable
        columns={[
          { key: 'number', label: t('الرقم') },
          { key: 'date', label: t('التاريخ') },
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
              <RegisterRow key={invoice.id}>
                <RegisterCell>
                  <Link
                    to={`/accounting/client-invoices/${invoice.id}`}
                    className={cn('font-mono font-semibold hover:underline', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}
                  >
                    {invoice.number}
                  </Link>
                </RegisterCell>
                <RegisterCell>
                  <span className="text-xs text-slate-600">{invoice.invoice_date}</span>
                </RegisterCell>
                <RegisterCell>{invoice.client ? localizedName(invoice.client) : '—'}</RegisterCell>
                <RegisterCell>
                  <span className="font-mono text-xs">{invoice.shipment?.transaction_number ?? '—'}</span>
                </RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className="font-mono font-semibold">{formatMoney(invoice.total)}</span>
                </RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className={cn('font-mono', invoice.balance_total !== invoice.total ? 'text-amber-700' : 'text-slate-500')}>
                    {formatMoney(invoice.balance_total)}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  {!cancelled && invoice.payment_status ? (
                    <>
                      <span className={cn('rounded-full px-2 py-0.5 text-[11px]', PAYMENT_STYLES[invoice.payment_status])}>{PAYMENT_LABELS[invoice.payment_status]}</span>
                      {invoice.payment_status === 'partial' && invoice.remaining_amount !== null ? (
                        <span dir="ltr" className="ms-1 font-mono text-xs text-slate-500">{formatMoney(invoice.remaining_amount)}</span>
                      ) : null}
                    </>
                  ) : (
                    '—'
                  )}
                </RegisterCell>
                <RegisterCell>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px]', cancelled ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700')}>
                    {cancelled ? t('ملغاة') : t('مصدرة')}
                  </span>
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
    </TransportListPageLayout>
  )
}
