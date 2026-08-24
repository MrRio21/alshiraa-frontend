import { useState } from 'react'
import { Eye, Loader2, Pencil, CheckCircle, Ban, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Pagination } from '@/components/shared/Pagination'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import {
  TRANSPORT_EXPENSE_PERMISSIONS,
  TRANSPORT_EXPENSE_STATUS_FILTER_OPTIONS,
  TRANSPORT_EXPENSE_TYPE_SUGGESTIONS,
} from '../../constants/transportExpense.constants'
import { useTransportExpenses } from '../../hooks/useTransportExpenses'
import {
  canApproveExpense,
  canCancelExpense,
  canDeleteExpense,
  canEditExpense,
} from '../../utils/transportExpense.helpers'
import {
  formatTransportDate,
  formatTransportMoney,
} from '../../utils/transportOrder.helpers'
import { TransportExpenseStatusBadge } from './TransportExpenseStatusBadge'
import type { TransportExpense, TransportExpenseListParams, TransportExpenseStatus } from '../../types/transportExpense.type'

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
  enabled = true,
  onView,
  onEdit,
  onApprove,
  onCancel,
  onDelete,
}: TransportExpensesListProps) {
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch] = useState('')

  const params: TransportExpenseListParams = {
    page,
    per_page: 10,
    sort_by: 'expense_date',
    sort_dir: 'desc',
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter !== '' ? { status: statusFilter as TransportExpenseStatus } : {}),
    ...(typeFilter !== '' ? { expense_type: typeFilter } : {}),
  }

  const { data, isLoading, error } = useTransportExpenses(tripId, params, enabled)
  const items = getPaginatedItems(data)
  const total = getTotalCount(data)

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
        تعذر تحميل مصروفات الرحلة
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          className="input w-auto min-w-[180px]"
          placeholder="بحث..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
        />
        <select
          className="input w-auto min-w-[140px]"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_EXPENSE_STATUS_FILTER_OPTIONS.map((option) => (
            <option key={option.value || 'all'} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className="input w-auto min-w-[140px]"
          value={typeFilter}
          onChange={(event) => {
            setTypeFilter(event.target.value)
            setPage(1)
          }}
        >
          <option value="">جميع الأنواع</option>
          {TRANSPORT_EXPENSE_TYPE_SUGGESTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-slate-500 mr-auto">{total} مصروف</span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-md border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
          لا توجد مصروفات
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-right font-medium">#</th>
                <th className="px-3 py-2 text-right font-medium">النوع</th>
                <th className="px-3 py-2 text-right font-medium">المبلغ</th>
                <th className="px-3 py-2 text-right font-medium">التاريخ</th>
                <th className="px-3 py-2 text-right font-medium">الحالة</th>
                <th className="px-3 py-2 text-right font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((expense) => (
                <tr key={expense.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                  <td className="px-3 py-2" dir="ltr">
                    {expense.id}
                  </td>
                  <td className="px-3 py-2">
                    {expense.expense_type_label ?? expense.expense_type}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap" dir="ltr">
                    {formatTransportMoney(expense.amount, expense.currency_code)}
                  </td>
                  <td className="px-3 py-2">{formatTransportDate(expense.expense_date)}</td>
                  <td className="px-3 py-2">
                    <TransportExpenseStatusBadge
                      status={expense.status}
                      label={expense.status_label}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1">
                      <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.show}>
                        <button
                          type="button"
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                          title="عرض"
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
                            title="تعديل"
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
                            title="اعتماد"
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
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-md"
                            title="إلغاء"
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
                            title="حذف"
                            onClick={() => onDelete(expense)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </Can>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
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
