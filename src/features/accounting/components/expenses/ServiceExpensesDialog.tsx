import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, FileText, Pencil, Plus, Receipt, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useAuthStore } from '@/store/authStore'
import { formatAmount } from '../shared/formatAmount'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { SERVICE_EXPENSES_CANCEL, SERVICE_EXPENSES_STORE, SERVICE_EXPENSES_UPDATE } from '../../constants/permissions'
import { useCancelServiceExpense, useExpenseTaxSettings, useServiceExpenses } from '../../hooks/useServiceExpenses'
import type { ServiceExpense } from '../../types/serviceExpense.type'
import type { ShipmentServiceItem } from '../../types/shipmentService.type'
import type { ServiceExpensesView } from './ServiceExpenseButtons'
import { PaymentVoucherForm } from './PaymentVoucherForm'
import { PurchaseInvoiceForm } from './PurchaseInvoiceForm'
import { cancelHint } from './expenseFormUtils'

type Mode = { form: 'invoice' | 'voucher'; expense?: ServiceExpense } | null

interface ServiceExpensesDialogProps {
  item: ShipmentServiceItem | null
  /** 'add' opens on the choice of a purchase invoice or a payment voucher. */
  view?: ServiceExpensesView
  onClose: () => void
}

/** Expenses of one service: list, add a purchase invoice or payment voucher, edit, cancel. */
export function ServiceExpensesDialog({ item, view: startView = 'list', onClose }: ServiceExpensesDialogProps) {
  const itemId = item?.id ?? 0
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: expenses = [], isLoading } = useServiceExpenses(item ? itemId : null)
  const cancel = useCancelServiceExpense(itemId)
  const [mode, setMode] = useState<Mode>(null)
  const [view, setView] = useState<ServiceExpensesView>(startView)
  const canWrite = hasPermission(SERVICE_EXPENSES_STORE) || hasPermission(SERVICE_EXPENSES_UPDATE)
  const { data: taxSettings } = useExpenseTaxSettings(item !== null && canWrite)

  const close = () => {
    setMode(null)
    setView('list')
    onClose()
  }

  const formDone = () => {
    setMode(null)
    setView('list')
  }

  const partyOrAccount = (expense: ServiceExpense) =>
    expense.type === 'purchase_invoice'
      ? expense.party ? localizedName(expense.party) : '—'
      : expense.expense_account?.name ?? '—'

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {view === 'add' && !mode ? t('إضافة مصروف') : t('مصروفات الخدمة')} — {item?.service ? localizedName(item.service) : ''}
            {item?.shipment ? <span className="ms-2 font-mono text-sm text-slate-500">{item.shipment.transaction_number}</span> : null}
          </DialogTitle>
        </DialogHeader>

        {item ? (
          <dl className="grid grid-cols-4 gap-2 rounded-xl bg-slate-50 p-3 text-sm" data-testid="service-spend">
            <div><dt className="text-slate-500">{t('مبلغ الخدمة')}</dt><dd className="font-mono font-semibold" dir="ltr">{formatAmount(item.total ?? '0')}</dd></div>
            <div><dt className="text-slate-500">{t('مبلغ السائق')}</dt><dd className="font-mono" dir="ltr">{formatAmount(item.driver_amount ?? '0')}</dd></div>
            <div><dt className="text-slate-500">{t('المصروفات')}</dt><dd className="font-mono" dir="ltr">{formatAmount(item.expenses_total ?? '0')}</dd></div>
            <div><dt className="text-slate-500">{t('المتاح')}</dt><dd className="font-mono font-bold text-emerald-700" dir="ltr">{formatAmount(item.available_amount ?? '0')}</dd></div>
          </dl>
        ) : null}

        {mode ? (
          mode.form === 'invoice' ? (
            <PurchaseInvoiceForm itemId={itemId} taxRate={taxSettings?.purchase_tax_rate ?? 0} onDone={formDone} />
          ) : (
            <PaymentVoucherForm itemId={itemId} expense={mode.expense} onDone={formDone} />
          )
        ) : view === 'add' ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" data-testid="expense-kind-choice">
            <button
              type="button"
              className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-start hover:border-sky-300 hover:bg-sky-50"
              onClick={() => setMode({ form: 'invoice' })}
            >
              <FileText className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" aria-hidden />
              <span>
                <span className="block text-sm font-semibold text-slate-800">{t('فاتورة مشتريات')}</span>
                <span className="block text-xs text-slate-500">{t('من مورد أو ناقل، نقداً أو آجلاً، ومعها الضريبة')}</span>
              </span>
            </button>
            <button
              type="button"
              className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-start hover:border-amber-300 hover:bg-amber-50"
              onClick={() => setMode({ form: 'voucher' })}
            >
              <Receipt className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
              <span>
                <span className="block text-sm font-semibold text-slate-800">{t('سند صرف')}</span>
                <span className="block text-xs text-slate-500">{t('صرف نقدي مباشر من خزينة أو بنك')}</span>
              </span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {hasPermission(SERVICE_EXPENSES_STORE) ? (
              <div className="flex gap-2">
                <Button type="button" onClick={() => setMode({ form: 'invoice' })}>
                  <Plus className="h-4 w-4" />
                  {t('فاتورة مشتريات')}
                </Button>
                <Button type="button" variant="outline" onClick={() => setMode({ form: 'voucher' })}>
                  <Plus className="h-4 w-4" />
                  {t('سند صرف')}
                </Button>
              </div>
            ) : null}

            {isLoading ? <p className="text-sm text-slate-500">{t('جارٍ التحميل...')}</p> : null}
            {!isLoading && expenses.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                {t('لا توجد مصروفات على هذه الخدمة')}
              </p>
            ) : null}

            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200" data-testid="service-expenses">
              {expenses.map((expense) => (
                <li key={expense.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                  {expense.type === 'purchase_invoice' ? (
                    <FileText className="h-4 w-4 text-sky-600" aria-hidden />
                  ) : (
                    <Receipt className="h-4 w-4 text-amber-600" aria-hidden />
                  )}
                  <span className="font-mono font-semibold text-slate-800">{expense.number}</span>
                  <span className="text-slate-600">{partyOrAccount(expense)}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px]', expense.payment_method === 'credit' ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700')}>
                    {expense.payment_method === 'credit' ? t('آجل') : expense.cash_account?.name ?? t('نقداً')}
                  </span>
                  <span className="text-xs text-slate-500">{formatDate(expense.expense_date)}</span>
                  {expense.journal_entry ? <span className="font-mono text-xs text-slate-400">{expense.journal_entry.entry_number}</span> : null}
                  <span className="ms-auto font-mono font-semibold" dir="ltr">{formatAmount(expense.total ?? '0')}</span>
                  {expense.purchase_invoice ? (
                    <Link
                      to={`/accounting/purchase-invoices/${expense.purchase_invoice.id}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-sky-50 hover:text-sky-700"
                      aria-label={`${t('عرض الفاتورة')} ${expense.number}`}
                      title={t('الفاتورة لا تُعدَّل؛ يمكنك من صفحتها إصدار إشعار دائن أو مدين')}
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                  ) : hasPermission(SERVICE_EXPENSES_UPDATE) ? (
                    <button
                      type="button"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-sky-50 hover:text-sky-700"
                      onClick={() => setMode({ form: 'voucher', expense })}
                      aria-label={`${t('تعديل')} ${expense.number}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  ) : null}
                  {hasPermission(SERVICE_EXPENSES_CANCEL) ? (
                    <button
                      type="button"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      onClick={() => {
                        if (confirm(`${t('إلغاء المصروف')} ${expense.number}؟ ${cancelHint(expense)}`)) cancel.mutate(expense.id)
                      }}
                      aria-label={`${t('إلغاء')} ${expense.number}`}
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
