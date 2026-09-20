import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Loader2, Receipt } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import { generalExpenseService } from '../api/generalExpenseService'
import {
  useGeneralExpenses,
  useUploadGeneralExpenseReceipt,
  useViewGeneralExpenseReceipt,
} from '../hooks/useGeneralExpenses'
import { ExpenseReceiptCell } from '@/features/transport/components/expenses/ExpenseReceiptCell'
import {
  authorizedDownloadError,
  openBlobInNewTab,
} from '../utils/authorizedDownload'
import { formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import type { GeneralExpense } from '../types/generalExpense.type'
import { t } from '@/i18n/t'

export function GeneralExpensesPage() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, error, refetch } = useGeneralExpenses({ page, per_page: 20 })
  const expenses = getPaginatedItems(data)
  const { mutate: uploadReceipt, isPending: isUploadingReceipt, variables: uploadVars } =
    useUploadGeneralExpenseReceipt()
  const { mutate: viewReceipt, isPending: isViewingReceipt, variables: viewVars } =
    useViewGeneralExpenseReceipt()

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض المصروفات العامة')}
        errorMessage={t('حدث خطأ في تحميل المصروفات العامة')}
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
            <Receipt className="h-5 w-5 text-navy-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('المصروفات العامة')}</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {t('مصروف عادي أو فاتورة مشتريات مدفوعة من صندوق أو بنك، مع مستند لكل بند.')}
            </p>
          </div>
        </div>
        <Can permission={FINANCE_PERMISSIONS.expensesStore}>
          <Link to="/finance/expenses/create" className="btn-primary">
            {t('تسجيل مصروف عام')}
          </Link>
        </Can>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                <th className="table-cell">{t('الرقم')}</th>
                <th className="table-cell">{t('النوع')}</th>
                <th className="table-cell">{t('الوصف')}</th>
                <th className="table-cell">{t('البنود')}</th>
                <th className="table-cell">{t('المبلغ')}</th>
                <th className="table-cell">{t('الحساب')}</th>
                <th className="table-cell">{t('المستند')}</th>
                <th className="table-cell">{t('التاريخ')}</th>
                <th className="table-cell">{t('طباعة')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={9} />
              ) : expenses.length === 0 ? (
                <EmptyState title={t('لا توجد مصروفات عامة')} colSpan={9} />
              ) : (
                expenses.map((expense) => (
                  <tr key={expense.id} className="table-row">
                    <td className="table-cell font-mono" dir="ltr">
                      {expense.voucher_number ?? expense.expense_number}
                    </td>
                    <td className="table-cell">
                      {expense.is_purchase_invoice ? t('فاتورة مشتريات') : t('مصروف عادي')}
                    </td>
                    <td className="table-cell">
                      <div className="font-medium text-slate-800">{expense.description}</div>
                      <div className="text-xs text-slate-500">
                        {expense.is_purchase_invoice
                          ? expense.invoice_number || expense.supplier?.name_ar || expense.category
                          : expense.category}
                      </div>
                    </td>
                    <td className="table-cell">
                      {expense.lines_count ?? expense.lines?.length ?? 1}
                    </td>
                    <td className="table-cell">
                      {formatInvoiceMoney(expense.amount, expense.currency_code)}
                    </td>
                    <td className="table-cell text-sm">
                      {expense.account
                        ? `${expense.account.code} — ${expense.account.name_ar || expense.account.code}`
                        : '—'}
                    </td>
                    <td className="table-cell">
                      <Can
                        permission={FINANCE_PERMISSIONS.expensesStore}
                        fallback={
                          <ExpenseReceiptCell
                            hasReceipt={expense.receipt_exists === true}
                            onView={
                              expense.receipt_exists
                                ? () => viewReceipt({ expenseId: expense.id })
                                : undefined
                            }
                            viewing={isViewingReceipt && viewVars?.expenseId === expense.id}
                            testId={`general-expense-doc-${expense.id}`}
                          />
                        }
                      >
                        <ExpenseReceiptCell
                          hasReceipt={expense.receipt_exists === true}
                          canUpload
                          onView={
                            expense.receipt_exists
                              ? () => viewReceipt({ expenseId: expense.id })
                              : undefined
                          }
                          onUpload={(file) => uploadReceipt({ expenseId: expense.id, file })}
                          viewing={isViewingReceipt && viewVars?.expenseId === expense.id}
                          uploading={isUploadingReceipt && uploadVars?.expenseId === expense.id}
                          testId={`general-expense-doc-${expense.id}`}
                        />
                      </Can>
                    </td>
                    <td className="table-cell">{formatInvoiceDate(expense.expense_date)}</td>
                    <td className="table-cell">
                      <PrintVoucherButton expense={expense} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  )
}

function PrintVoucherButton({ expense }: { expense: GeneralExpense }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <Can permission={FINANCE_PERMISSIONS.expensesPrint}>
      <div className="inline-flex flex-col items-start gap-1">
        <Button
          type="button"
          variant="outline"
          className="btn-sm"
          disabled={loading}
          onClick={async () => {
            setLoading(true)
            setError(null)
            try {
              const blob = await generalExpenseService.print(expense.id)
              openBlobInNewTab(blob)
            } catch (err) {
              setError(authorizedDownloadError(err, t('تعذر طباعة المصروف')))
            } finally {
              setLoading(false)
            }
          }}
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
          {t('طباعة')}
        </Button>
        {error ? <span className="text-xs text-red-600">{error}</span> : null}
      </div>
    </Can>
  )
}
