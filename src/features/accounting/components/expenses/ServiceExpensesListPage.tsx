import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Banknote, Eye, FileText, Pencil, Receipt, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SelectField } from '@/components/ui/select-field'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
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
import { SERVICE_EXPENSES_CANCEL, SERVICE_EXPENSES_UPDATE } from '../../constants/permissions'
import { useAllServiceExpenses, useCancelServiceExpense } from '../../hooks/useServiceExpenses'
import type { ServiceExpense, ServiceExpenseType } from '../../types/serviceExpense.type'
import { PaymentVoucherForm } from './PaymentVoucherForm'
import { cancelHint } from './expenseFormUtils'
import { AmountText } from '../shared/AmountText'
import { SummaryCards, type SummaryCardItem } from '../shared/SummaryCards'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'
const CARD_AMOUNT = 'text-base sm:text-lg'

/** Cancel button bound to the expense's own service (the hook invalidates that service's lists). */
function CancelExpenseButton({ expense }: { expense: ServiceExpense }) {
  const cancel = useCancelServiceExpense(expense.shipment_service_item_id)

  return (
    <button
      type="button"
      className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
      onClick={() => {
        if (confirm(`${t('إلغاء المصروف')} ${expense.number}؟ ${cancelHint(expense)}`)) cancel.mutate(expense.id)
      }}
      aria-label={`${t('إلغاء')} ${expense.number}`}
    >
      <XCircle className="h-4 w-4" />
    </button>
  )
}

/** Every active purchase invoice and payment voucher, newest first: search, edit, cancel. */
export function ServiceExpensesListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [type, setType] = useState<ServiceExpenseType | ''>('')
  const [editing, setEditing] = useState<ServiceExpense | null>(null)
  const { data, isLoading, error } = useAllServiceExpenses({ page, per_page: 15, search: search || undefined, type: type || undefined })
  const expenses = getPaginatedItems(data)
  const cols = 7
  const summary = data?.summary ?? null
  const summaryCards: SummaryCardItem[] = summary
    ? [
        { key: 'total', label: t('إجمالي المصروفات'), value: <AmountText value={summary.total} className={CARD_AMOUNT} />, hint: t('بعد الإشعارات'), icon: Banknote, tone: 'bg-navy-50 text-navy-700' },
        { key: 'invoices', label: t('فواتير المشتريات'), value: <AmountText value={summary.purchase_invoices_total} className={CARD_AMOUNT} />, icon: FileText, tone: 'bg-sky-50 text-sky-600' },
        { key: 'vouchers', label: t('سندات الصرف'), value: <AmountText value={summary.payment_vouchers_total} className={CARD_AMOUNT} />, icon: Receipt, tone: 'bg-amber-50 text-amber-600' },
        { key: 'count', label: t('عدد المصروفات'), value: summary.active_count.toLocaleString('en-US'), icon: Banknote, tone: 'bg-slate-100 text-slate-600' },
      ]
    : []

  const who = (expense: ServiceExpense) =>
    expense.type === 'purchase_invoice'
      ? expense.party ? localizedName(expense.party) : '—'
      : expense.expense_account?.name ?? '—'

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('مصروفات الخدمات')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          {t('فواتير المشتريات وسندات الصرف على خدمات الشحنات')} — {getTotalCount(data)} {t('مصروف')}
        </p>
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث برقم المصروف أو فاتورة المورد أو الجهة أو رقم الشحنة...')}
        panelId="service-expenses-filters"
      >
        <TransportFilterField label={t('النوع')}>
          <SelectField
            size="sm"
            aria-label={t('النوع')}
            className="lg:w-44"
            placeholder={t('الكل')}
            options={[
              { value: 'purchase_invoice', label: t('فواتير المشتريات') },
              { value: 'payment_voucher', label: t('سندات الصرف') },
            ]}
            value={type}
            onChange={(next) => {
              setType((next ?? '') as ServiceExpenseType | '')
              setPage(1)
            }}
          />
        </TransportFilterField>
      </TransportListFilters>

      <SummaryCards items={summaryCards} loading={isLoading && !data} />

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل المصروفات')}</p> : null}

      <RegisterTable
        tableClassName={hideCols({ 3: 'xl', 5: 'lg' })}
        columns={[
          { key: 'number', label: t('الرقم / التاريخ') },
          { key: 'shipment', label: t('الشحنة') },
          { key: 'service', label: t('الخدمة') },
          { key: 'who', label: t('الجهة / حساب الصرف') },
          { key: 'payment', label: t('الدفع') },
          { key: 'total', label: t('الإجمالي') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && expenses.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={cols} />
        ) : expenses.length === 0 ? (
          <EmptyState title={t('لا توجد مصروفات')} description={t('المصروفات تُضاف من شاشة خدمات الشحنات')} icon={Receipt} colSpan={cols} />
        ) : (
          expenses.map((expense) => (
            <RegisterRow key={expense.id}>
              <RegisterCell>
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-800">
                  {expense.type === 'purchase_invoice' ? <FileText className="h-4 w-4 text-sky-600" aria-hidden /> : <Receipt className="h-4 w-4 text-amber-600" aria-hidden />}
                  {expense.number}
                </span>
                <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">
                  {expense.expense_date}
                  {expense.supplier_invoice_number ? <span className="ms-1.5 text-slate-400">· {expense.supplier_invoice_number}</span> : null}
                </span>
              </RegisterCell>
              <RegisterCell>
                <button
                  type="button"
                  className="font-mono text-navy-700 hover:underline"
                  onClick={() => expense.service_item && navigate(`/accounting/shipments/${expense.service_item.shipment_id}`)}
                >
                  {expense.service_item?.shipment?.transaction_number ?? '—'}
                </button>
                {expense.service_item?.shipment?.client ? (
                  <span className="block text-xs text-slate-500">{localizedName(expense.service_item.shipment.client)}</span>
                ) : null}
              </RegisterCell>
              <RegisterCell>{expense.service_item?.service ? localizedName(expense.service_item.service) : '—'}</RegisterCell>
              <RegisterCell>{who(expense)}</RegisterCell>
              <RegisterCell>
                <span className={cn('inline-block max-w-[11rem] truncate rounded-md px-2 py-0.5 text-[11px] font-medium', expense.payment_method === 'credit' ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700')}>
                  {expense.payment_method === 'credit' ? t('آجل') : expense.cash_account?.name ?? t('نقداً')}
                </span>
              </RegisterCell>
              <RegisterCell>
                <AmountText value={expense.total ?? '0'} />
              </RegisterCell>
              <RegisterCell actions>
                <div className="flex items-center gap-0.5">
                  {expense.purchase_invoice ? (
                    <Link
                      to={`/accounting/purchase-invoices/${expense.purchase_invoice.id}`}
                      className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                      aria-label={`${t('عرض الفاتورة')} ${expense.number}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                  ) : hasPermission(SERVICE_EXPENSES_UPDATE) ? (
                    <button
                      type="button"
                      className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                      onClick={() => setEditing(expense)}
                      aria-label={`${t('تعديل')} ${expense.number}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  ) : null}
                  {hasPermission(SERVICE_EXPENSES_CANCEL) ? <CancelExpenseButton expense={expense} /> : null}
                </div>
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {t('تعديل')} {editing?.number}
            </DialogTitle>
          </DialogHeader>
          {editing ? <PaymentVoucherForm itemId={editing.shipment_service_item_id} expense={editing} onDone={() => setEditing(null)} /> : null}
        </DialogContent>
      </Dialog>
    </TransportListPageLayout>
  )
}
