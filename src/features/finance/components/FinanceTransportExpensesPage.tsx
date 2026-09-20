import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Truck } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import { getTransportExpenseTypeLabel } from '@/features/transport/constants/transportExpense.constants'
import { expenseAssignmentDetails, expenseCreatedByName } from '@/features/transport/utils/transportExpense.helpers'
import { TransportExpenseStatusBadge } from '@/features/transport/components/expenses/TransportExpenseStatusBadge'
import { ExpenseReceiptCell } from '@/features/transport/components/expenses/ExpenseReceiptCell'
import { formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import { PostTransportExpenseJournalDialog } from './PostTransportExpenseJournalDialog'
import {
  useCreateFinanceVehicleTransportExpense,
  useFinanceTransportExpenses,
  usePostFinanceTransportExpenseJournal,
  useUploadFinanceTransportExpenseReceipt,
  useViewFinanceTransportExpenseReceipt,
} from '../hooks/useFinanceTransportExpenses'
import type {
  CreateFinanceVehicleTransportExpensePayload,
  FinanceTransportExpense,
  TransportExpenseLedgerKind,
} from '../types/financeTransportExpense.type'
import { t } from '@/i18n/t'

const TABS: Array<{ kind: TransportExpenseLedgerKind; label: string }> = [
  { kind: 'vehicle', label: 'مصروف مركبة' },
  { kind: 'trip', label: 'مصروف رحلة' },
]

const LEDGER_ACCOUNT = '5210 — مصروفات النقل'

function vehicleLabel(expense: FinanceTransportExpense): string {
  if (expense.vehicle_number?.trim()) return expense.vehicle_number.trim()
  const vehicle = expense.vehicle
  if (!vehicle) return '—'
  const plate = [vehicle.plate_letters_en, vehicle.plate_number].filter(Boolean).join(' ')
  return plate || vehicle.vehicle_code || '—'
}

function assignmentSummary(expense: FinanceTransportExpense): string {
  return expenseAssignmentDetails(expense)
    .map((item) => `${item.label} ${item.value}`)
    .join(' · ')
}

export function FinanceTransportExpensesPage() {
  const [kind, setKind] = useState<TransportExpenseLedgerKind>('vehicle')
  const [page, setPage] = useState(1)
  const [postingExpense, setPostingExpense] = useState<FinanceTransportExpense | null>(null)
  const [creatingVehicle, setCreatingVehicle] = useState(false)
  const { data, isLoading, isError, error, refetch } = useFinanceTransportExpenses({
    page,
    per_page: 20,
    kind,
  })
  const expenses = getPaginatedItems(data)
  const { mutate: postJournal, isPending: isPosting } = usePostFinanceTransportExpenseJournal()
  const { mutate: createVehicleExpense, isPending: isCreatingVehicle } =
    useCreateFinanceVehicleTransportExpense()
  const { mutate: uploadReceipt, isPending: isUploadingReceipt, variables: uploadVars } =
    useUploadFinanceTransportExpenseReceipt()
  const { mutate: viewReceipt, isPending: isViewingReceipt, variables: viewVars } =
    useViewFinanceTransportExpenseReceipt()

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض مصروفات النقل')}
        errorMessage={t('حدث خطأ في تحميل مصروفات النقل')}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <Truck className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('مصروفات النقل')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {kind === 'vehicle'
                ? t('مصروف مركبة عام ينشئه الحسابات بدون رحلة، على حساب 5210.')
                : t('مصروف الرحلة يُرحَّل كمصروف عادي أو فاتورة مشتريات على حساب 5210.')}
            </p>
          </div>
        </div>
        {kind === 'vehicle' ? (
          <Can permission={FINANCE_PERMISSIONS.expensesStore}>
            <Button type="button" onClick={() => setCreatingVehicle(true)} data-testid="add-vehicle-expense">
              {t('إضافة مصروف مركبة')}
            </Button>
          </Can>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('نوع مصروف النقل')}>
        {TABS.map((tab) => {
          const selected = tab.kind === kind
          return (
            <button
              key={tab.kind}
              type="button"
              role="tab"
              aria-selected={selected}
              data-testid={`ledger-kind-${tab.kind}`}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                selected
                  ? 'border-navy-600 bg-navy-50 text-navy-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
              onClick={() => {
                setKind(tab.kind)
                setPage(1)
              }}
            >
              {t(tab.label)}
            </button>
          )
        })}
      </div>

      <p className="text-xs text-slate-500" data-testid="ledger-account-hint">
        {t('الحساب')}: {LEDGER_ACCOUNT}
      </p>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('التاريخ')}</th>
                <th className="table-cell">{t('النوع')}</th>
                <th className="table-cell">{kind === 'vehicle' ? t('المركبة') : t('الرحلة')}</th>
                {kind === 'trip' ? <th className="table-cell">{t('بيانات الرحلة')}</th> : null}
                <th className="table-cell">{t('أنشئ بواسطة')}</th>
                <th className="table-cell">{t('المبلغ')}</th>
                <th className="table-cell">{t('المستند')}</th>
                <th className="table-cell">{t('الحساب')}</th>
                <th className="table-cell">{t('الحالة')}</th>
                <th className="table-cell">{t('القيد المحاسبي')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={kind === 'trip' ? 10 : 9} />
              ) : expenses.length === 0 ? (
                <EmptyState title={t('لا توجد مصروفات نقل')} colSpan={kind === 'trip' ? 10 : 9} />
              ) : (
                expenses.map((expense) => {
                  const canPost = expense.status === 'approved' && !expense.journal_entry
                  return (
                    <tr key={expense.id} className="table-row" data-testid={`ledger-row-${expense.id}`}>
                      <td className="table-cell">{formatInvoiceDate(expense.expense_date)}</td>
                      <td className="table-cell">
                        {getTransportExpenseTypeLabel(expense.expense_type)}
                      </td>
                      <td className="table-cell">
                        {kind === 'vehicle' ? (
                          <span dir="ltr">{vehicleLabel(expense)}</span>
                        ) : expense.trip?.trip_number ? (
                          expense.transport_order_id ? (
                            <Link
                              to={`/transport/orders/${expense.transport_order_id}`}
                              className="font-medium text-navy-700 hover:underline"
                              dir="ltr"
                            >
                              {expense.trip.trip_number}
                            </Link>
                          ) : (
                            <span dir="ltr">{expense.trip.trip_number}</span>
                          )
                        ) : (
                          '—'
                        )}
                      </td>
                      {kind === 'trip' ? (
                        <td className="table-cell text-xs leading-5 text-slate-600">
                          {assignmentSummary(expense) || '—'}
                        </td>
                      ) : null}
                      <td className="table-cell text-sm">
                        {expenseCreatedByName(expense) ?? '—'}
                      </td>
                      <td className="table-cell">
                        {formatInvoiceMoney(expense.amount, expense.currency_code)}
                      </td>
                      <td className="table-cell">
                        <Can
                          anyOf={[FINANCE_PERMISSIONS.expensesStore, 'transport-expenses.update']}
                          fallback={
                            <ExpenseReceiptCell
                              hasReceipt={expense.receipt_exists === true}
                              onView={
                                expense.receipt_exists
                                  ? () => viewReceipt({ expenseId: expense.id })
                                  : undefined
                              }
                              viewing={isViewingReceipt && viewVars?.expenseId === expense.id}
                              testId={`ledger-doc-${expense.id}`}
                            />
                          }
                        >
                          <ExpenseReceiptCell
                            hasReceipt={expense.receipt_exists === true}
                            canUpload={expense.status !== 'cancelled'}
                            onView={
                              expense.receipt_exists
                                ? () => viewReceipt({ expenseId: expense.id })
                                : undefined
                            }
                            onUpload={(file) => uploadReceipt({ expenseId: expense.id, file })}
                            viewing={isViewingReceipt && viewVars?.expenseId === expense.id}
                            uploading={isUploadingReceipt && uploadVars?.expenseId === expense.id}
                            testId={`ledger-doc-${expense.id}`}
                          />
                        </Can>
                      </td>
                      <td className="table-cell text-sm">
                        {expense.account
                          ? `${expense.account.code} — ${t('مصروفات النقل')}`
                          : LEDGER_ACCOUNT}
                      </td>
                      <td className="table-cell">
                        <TransportExpenseStatusBadge status={expense.status} />
                      </td>
                      <td className="table-cell">
                        {expense.journal_entry ? (
                          <div>
                            <span className="font-mono text-sm" dir="ltr">
                              {expense.journal_entry.entry_number}
                            </span>
                            {expense.invoice_number ? (
                              <div className="text-[11px] text-slate-500">
                                {t('فاتورة')} {expense.invoice_number}
                              </div>
                            ) : null}
                          </div>
                        ) : canPost ? (
                          <Can permission={FINANCE_PERMISSIONS.expensesStore}>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setPostingExpense(expense)}
                            >
                              {t('ترحيل قيد محاسبي')}
                            </Button>
                          </Can>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {expense.status === 'pending'
                              ? t('بانتظار الاعتماد')
                              : t('غير قابل للترحيل')}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination
        meta={data?.meta}
        onPageChange={(next) => {
          setPage(next)
        }}
      />

      <PostTransportExpenseJournalDialog
        expense={postingExpense}
        open={postingExpense != null}
        submitting={isPosting}
        onOpenChange={(open) => {
          if (!open) setPostingExpense(null)
        }}
        onSubmit={(payload) => {
          if (!postingExpense) return
          postJournal(
            { expenseId: postingExpense.id, ...payload },
            { onSuccess: () => setPostingExpense(null) }
          )
        }}
      />
      <PostTransportExpenseJournalDialog
        expense={null}
        createVehicle
        open={creatingVehicle}
        submitting={isCreatingVehicle}
        onOpenChange={(open) => {
          if (!open) setCreatingVehicle(false)
        }}
        onSubmit={(payload) => {
          if (!('vehicle_id' in payload)) return
          createVehicleExpense(payload as CreateFinanceVehicleTransportExpensePayload, {
            onSuccess: () => setCreatingVehicle(false),
          })
        }}
      />
    </div>
  )
}
