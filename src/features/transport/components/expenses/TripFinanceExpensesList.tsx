import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  TRANSPORT_EXPENSE_PERMISSIONS,
  getTransportExpenseTypeLabel,
} from '../../constants/transportExpense.constants'
import {
  useTransportExpenses,
  useUploadTransportExpenseReceipt,
  useViewTransportExpenseReceipt,
} from '../../hooks/useTransportExpenses'
import {
  canManageExpenseReceipt,
  expenseHasReceipt,
  expenseAssignmentDetails,
  expenseCreatedByName,
} from '../../utils/transportExpense.helpers'
import { formatTransportDate, formatTransportMoney } from '../../utils/transportOrder.helpers'
import { TransportExpenseStatusBadge } from './TransportExpenseStatusBadge'
import { ExpenseReceiptCell } from './ExpenseReceiptCell'
import type { TransportExpense } from '../../types/transportExpense.type'
import { t } from '@/i18n/t'

interface TripFinanceExpensesListProps {
  tripId: number
  currencyCode?: string | null
  enabled?: boolean
  onSelect?: (expense: TransportExpense) => void
}

export function TripFinanceExpensesList({
  tripId,
  currencyCode,
  enabled = true,
  onSelect,
}: TripFinanceExpensesListProps) {
  const { mutate: viewReceipt, isPending: isViewingReceipt, variables: viewVars } =
    useViewTransportExpenseReceipt()
  const { mutate: uploadReceipt, isPending: isUploadingReceipt, variables: uploadVars } =
    useUploadTransportExpenseReceipt()
  const { data, isLoading, error } = useTransportExpenses(
    tripId,
    { per_page: 50, sort_by: 'expense_date', sort_dir: 'desc' },
    enabled
  )
  const items = getPaginatedItems(data)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error) {
    return <p className="px-1 py-3 text-sm text-amber-700">{t('تعذر تحميل مصروفات الرحلة')}</p>
  }

  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center text-sm text-slate-500">
        {t('لا توجد مصروفات على هذه الرحلة')}
      </p>
    )
  }

  return (
    <ul className="space-y-2" data-testid="trip-finance-expenses">
      {items.map((expense) => (
        <li key={expense.id}>
          <FinanceExpenseRow
            expense={expense}
            currencyCode={currencyCode}
            viewingReceipt={isViewingReceipt && viewVars?.expenseId === expense.id}
            uploadingReceipt={isUploadingReceipt && uploadVars?.expenseId === expense.id}
            onViewReceipt={() => viewReceipt({ tripId, expenseId: expense.id })}
            onUploadReceipt={(file) => uploadReceipt({ tripId, expenseId: expense.id, file })}
            onSelect={onSelect ? () => onSelect(expense) : undefined}
          />
        </li>
      ))}
    </ul>
  )
}

function FinanceExpenseRow({
  expense,
  currencyCode,
  viewingReceipt,
  uploadingReceipt,
  onViewReceipt,
  onUploadReceipt,
  onSelect,
}: {
  expense: TransportExpense
  currencyCode?: string | null
  viewingReceipt: boolean
  uploadingReceipt: boolean
  onViewReceipt: () => void
  onUploadReceipt: (file: File) => void
  onSelect?: () => void
}) {
  const hasReceipt = expenseHasReceipt(expense)
  const currency = expense.currency_code || currencyCode
  const assignment = expenseAssignmentDetails(expense)

  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 ${
        onSelect ? 'cursor-pointer hover:border-slate-300 hover:bg-slate-50/80' : ''
      }`}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (!onSelect) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect()
        }
      }}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-800">
          {getTransportExpenseTypeLabel(expense.expense_type)}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-400">
          {formatTransportDate(expense.expense_date)}
          {expenseCreatedByName(expense) ? ` · ${t('أنشئ بواسطة')} ${expenseCreatedByName(expense)}` : ''}
          {expense.notes?.trim() ? ` · ${expense.notes.trim()}` : ''}
        </p>
        {assignment.length > 0 ? (
          <p className="mt-1 text-[11px] leading-5 text-slate-500" data-testid="expense-assignment">
            {assignment.map((item) => `${item.label} ${item.value}`).join(' · ')}
          </p>
        ) : null}
      </div>
      <p className="text-sm font-semibold tabular-nums text-slate-900" dir="ltr">
        {formatTransportMoney(expense.amount, currency)}
      </p>
      <TransportExpenseStatusBadge status={expense.status} />
      <div
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <Can
          anyOf={[TRANSPORT_EXPENSE_PERMISSIONS.update, TRANSPORT_EXPENSE_PERMISSIONS.store]}
          fallback={
            <ExpenseReceiptCell
              hasReceipt={hasReceipt}
              onView={hasReceipt ? onViewReceipt : undefined}
              viewing={viewingReceipt}
            />
          }
        >
          <ExpenseReceiptCell
            hasReceipt={hasReceipt}
            canUpload={canManageExpenseReceipt(expense)}
            onView={hasReceipt ? onViewReceipt : undefined}
            onUpload={onUploadReceipt}
            viewing={viewingReceipt}
            uploading={uploadingReceipt}
          />
        </Can>
      </div>
    </div>
  )
}
