import { useState } from 'react'
import { Eye, Loader2, Pencil, CheckCircle, Ban, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Pagination } from '@/components/shared/Pagination'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { cn } from '@/lib/utils'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import {
  TRANSPORT_EXPENSE_PERMISSIONS,
  TRANSPORT_EXPENSE_STATUS_FILTER_OPTIONS,
  getTransportExpenseTypeLabel,
} from '../../constants/transportExpense.constants'
import { useTransportExpenses, useUploadTransportExpenseReceipt, useViewTransportExpenseReceipt } from '../../hooks/useTransportExpenses'
import {
  canApproveExpense,
  canCancelExpense,
  canDeleteExpense,
  canEditExpense,
  canManageExpenseReceipt,
  expenseHasReceipt,
  expenseCreatedByName,
} from '../../utils/transportExpense.helpers'
import {
  formatTransportDate,
  formatTransportDateTime,
  formatTransportMoney,
} from '../../utils/transportOrder.helpers'
import { TransportExpenseStatusBadge } from './TransportExpenseStatusBadge'
import { ExpenseReceiptCell } from './ExpenseReceiptCell'
import type { TransportExpense, TransportExpenseListParams, TransportExpenseStatus } from '../../types/transportExpense.type'
import { t } from '@/i18n/t'

interface TransportExpensesListProps {
  tripId: number
  orderId?: number
  enabled?: boolean
  onView: (expense: TransportExpense) => void
  onEdit: (expense: TransportExpense) => void
  onApprove: (expense: TransportExpense) => void
  onCancel: (expense: TransportExpense) => void
  onDelete: (expense: TransportExpense) => void
}

export function TransportExpensesList({
  tripId,
  orderId,
  enabled = true,
  onView,
  onEdit,
  onApprove,
  onCancel,
  onDelete,
}: TransportExpensesListProps) {
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const { mutate: viewReceipt, isPending: isViewingReceipt, variables: viewVars } = useViewTransportExpenseReceipt()
  const { mutate: uploadReceipt, isPending: isUploadingReceipt, variables: uploadVars } =
    useUploadTransportExpenseReceipt()

  const params: TransportExpenseListParams = {
    page,
    per_page: 10,
    sort_by: 'expense_date',
    sort_dir: 'desc',
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter !== '' ? { status: statusFilter as TransportExpenseStatus } : {}),
  }

  const { data, isLoading, error } = useTransportExpenses(tripId, params, enabled)
  const items = getPaginatedItems(data)
  const total = getTotalCount(data)
  const statusLabel = TRANSPORT_EXPENSE_STATUS_FILTER_OPTIONS.find((option) => option.value === statusFilter)?.label
  const filterChips =
    statusFilter && statusLabel ? [{ key: 'status', label: statusLabel }] : []

  function resetFilters() {
    setStatusFilter('')
    setPage(1)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        
        {t('تعذر تحميل مصروفات الرحلة')}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('بحث في النوع أو الملاحظات...')}
        chips={filterChips}
        onClearChip={resetFilters}
        onReset={resetFilters}
        panelId="transport-expenses-filters"
      >
        <TransportFilterField label={t('الحالة')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[160px]')}
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value)
              setPage(1)
            }}
          >
            {TRANSPORT_EXPENSE_STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>
      <p className="text-xs text-slate-500">{total} {t('مصروف')}</p>

      {items.length === 0 ? (
        <div className="rounded-md border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
          
          {t('لا توجد مصروفات على هذه الرحلة')}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-start font-medium whitespace-nowrap">{t('نوع المصروف')}</th>
                <th className="px-3 py-2 text-start font-medium whitespace-nowrap">{t('المبلغ')}</th>
                <th className="px-3 py-2 text-start font-medium whitespace-nowrap">{t('العملة')}</th>
                <th className="px-3 py-2 text-start font-medium whitespace-nowrap">{t('تاريخ المصروف')}</th>
                <th className="px-3 py-2 text-start font-medium">{t('ملاحظات')}</th>
                <th className="px-3 py-2 text-start font-medium whitespace-nowrap">{t('الحالة')}</th>
                <th className="px-3 py-2 text-start font-medium whitespace-nowrap">{t('المستند')}</th>
                <th className="px-3 py-2 text-start font-medium whitespace-nowrap">{t('أنشئ بواسطة')}</th>
                <th className="px-3 py-2 text-start font-medium whitespace-nowrap">{t('الاعتماد / الإلغاء')}</th>
                <th className="px-3 py-2 text-start font-medium whitespace-nowrap">{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((expense) => {
                const pending = expense.status === 'pending'
                return (
                  <tr
                    key={expense.id}
                    className={`border-t border-slate-100 ${
                      pending ? 'bg-amber-50/70' : 'hover:bg-slate-50/50'
                    }`}
                  >
                    <td className="px-3 py-2 font-medium text-slate-800">
                      {getTransportExpenseTypeLabel(expense.expense_type)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap" dir="ltr">
                      {formatTransportMoney(expense.amount)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap" dir="ltr">
                      {expense.currency_code || '—'}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {formatTransportDate(expense.expense_date)}
                    </td>
                    <td className="px-3 py-2 max-w-[180px] truncate" title={expense.notes ?? ''}>
                      {expense.notes?.trim() ? expense.notes : '—'}
                    </td>
                    <td className="px-3 py-2">
                      <TransportExpenseStatusBadge status={expense.status} />
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <Can
                        anyOf={[
                          TRANSPORT_EXPENSE_PERMISSIONS.update,
                          TRANSPORT_EXPENSE_PERMISSIONS.store,
                        ]}
                        fallback={
                          <ExpenseReceiptCell
                            hasReceipt={expenseHasReceipt(expense)}
                            onView={
                              expenseHasReceipt(expense)
                                ? () => viewReceipt({ tripId, expenseId: expense.id })
                                : undefined
                            }
                            viewing={isViewingReceipt && viewVars?.expenseId === expense.id}
                          />
                        }
                      >
                        <ExpenseReceiptCell
                          hasReceipt={expenseHasReceipt(expense)}
                          canUpload={canManageExpenseReceipt(expense)}
                          onView={
                            expenseHasReceipt(expense)
                              ? () => viewReceipt({ tripId, expenseId: expense.id })
                              : undefined
                          }
                          onUpload={(file) =>
                            uploadReceipt({ tripId, expenseId: expense.id, file, orderId })
                          }
                          viewing={isViewingReceipt && viewVars?.expenseId === expense.id}
                          uploading={isUploadingReceipt && uploadVars?.expenseId === expense.id}
                        />
                      </Can>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {expenseCreatedByName(expense) ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-xs leading-5">
                      {expense.status === 'approved' ? (
                        <div>
                          <div>{expense.approved_by_user?.name ?? '—'}</div>
                          <div className="text-slate-500">
                            {formatTransportDateTime(expense.approved_at)}
                          </div>
                        </div>
                      ) : expense.status === 'cancelled' ? (
                        <div>
                          <div>{expense.cancelled_by_user?.name ?? '—'}</div>
                          <div className="text-slate-500">
                            {formatTransportDateTime(expense.cancelled_at)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.show}>
                          <button
                            type="button"
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                            title={t('عرض')}
                            onClick={() => onView(expense)}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </Can>
                        {canEditExpense(expense) && (
                          <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.update}>
                            <button
                              type="button"
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md"
                              title={t('تعديل')}
                              onClick={() => onEdit(expense)}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </Can>
                        )}
                        {canApproveExpense(expense) && (
                          <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.approve}>
                            <button
                              type="button"
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md"
                              title={t('اعتماد')}
                              onClick={() => onApprove(expense)}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </button>
                          </Can>
                        )}
                        {canCancelExpense(expense) && (
                          <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.cancel}>
                            <button
                              type="button"
                              className="p-1.5 text-amber-700 hover:bg-amber-50 rounded-md"
                              title={t('إلغاء مع الاحتفاظ بالسجل')}
                              onClick={() => onCancel(expense)}
                            >
                              <Ban className="h-4 w-4" />
                            </button>
                          </Can>
                        )}
                        {canDeleteExpense(expense) && (
                          <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.destroy}>
                            <button
                              type="button"
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                              title={t('حذف نهائي')}
                              onClick={() => onDelete(expense)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </Can>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {data?.meta && data.meta.last_page > 1 && (
        <Pagination meta={data.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
