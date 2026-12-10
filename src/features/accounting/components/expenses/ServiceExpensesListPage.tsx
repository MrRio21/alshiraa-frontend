import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Pencil, Receipt, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { EmptyState } from '@/components/shared/EmptyState'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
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
import { SERVICE_EXPENSES_CANCEL, SERVICE_EXPENSES_UPDATE } from '../../constants/permissions'
import { useAllServiceExpenses, useCancelServiceExpense, useExpenseTaxSettings } from '../../hooks/useServiceExpenses'
import type { ServiceExpense, ServiceExpenseType } from '../../types/serviceExpense.type'
import { PaymentVoucherForm } from './PaymentVoucherForm'
import { PurchaseInvoiceForm } from './PurchaseInvoiceForm'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

/** Cancel button bound to the expense's own service (the hook invalidates that service's lists). */
function CancelExpenseButton({ expense }: { expense: ServiceExpense }) {
  const cancel = useCancelServiceExpense(expense.shipment_service_item_id)

  return (
    <button
      type="button"
      className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
      onClick={() => {
        if (confirm(`${t('إلغاء المصروف')} ${expense.number}؟ ${t('سيُلغى قيده أيضاً.')}`)) cancel.mutate(expense.id)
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
  const { data: taxSettings } = useExpenseTaxSettings(hasPermission(SERVICE_EXPENSES_UPDATE))
  const expenses = getPaginatedItems(data)
  const cols = 8

  const who = (expense: ServiceExpense) =>
    expense.type === 'purchase_invoice'
      ? expense.party ? localizedName(expense.party) : '—'
      : expense.expense_account?.name ?? '—'

  return (
    <TransportListPageLayout contentClassName="space-y-6">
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
          <select
            aria-label={t('النوع')}
            className={TRANSPORT_FILTER_CONTROL}
            value={type}
            onChange={(event) => {
              setType(event.target.value as ServiceExpenseType | '')
              setPage(1)
            }}
          >
            <option value="">{t('الكل')}</option>
            <option value="purchase_invoice">{t('فواتير المشتريات')}</option>
            <option value="payment_voucher">{t('سندات الصرف')}</option>
          </select>
        </TransportFilterField>
      </TransportListFilters>

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل المصروفات')}</p> : null}

      <RegisterTable
        columns={[
          { key: 'number', label: t('الرقم') },
          { key: 'date', label: t('التاريخ') },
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
                {expense.supplier_invoice_number ? <span className="block text-xs text-slate-500">{expense.supplier_invoice_number}</span> : null}
              </RegisterCell>
              <RegisterCell>
                <span className="text-xs text-slate-600">{expense.expense_date}</span>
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
                <span className={cn('rounded-full px-2 py-0.5 text-[11px]', expense.payment_method === 'credit' ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700')}>
                  {expense.payment_method === 'credit' ? t('آجل') : expense.cash_account?.name ?? t('نقداً')}
                </span>
              </RegisterCell>
              <RegisterCell>
                <span dir="ltr" className="font-mono font-semibold">{formatMoney(expense.total ?? '0')}</span>
              </RegisterCell>
              <RegisterCell actions>
                <div className="flex items-center gap-0.5">
                  {hasPermission(SERVICE_EXPENSES_UPDATE) ? (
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
          {editing ? (
            editing.type === 'purchase_invoice' ? (
              <PurchaseInvoiceForm
                itemId={editing.shipment_service_item_id}
                expense={editing}
                taxRate={taxSettings?.purchase_tax_rate ?? 0}
                onDone={() => setEditing(null)}
              />
            ) : (
              <PaymentVoucherForm itemId={editing.shipment_service_item_id} expense={editing} onDone={() => setEditing(null)} />
            )
          ) : null}
        </DialogContent>
      </Dialog>
    </TransportListPageLayout>
  )
}
