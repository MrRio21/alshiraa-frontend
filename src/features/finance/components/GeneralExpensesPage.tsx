import { useState } from 'react'
import { Loader2, Receipt } from 'lucide-react'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  CASH_BANK_LABELS,
  FINANCE_PERMISSIONS,
  GENERAL_EXPENSE_CATEGORIES,
  todayIsoDate,
} from '../constants/finance.constants'
import { useCreateGeneralExpense, useGeneralExpenses } from '../hooks/useGeneralExpenses'
import { formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'

export function GeneralExpensesPage() {
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)
  const { data, isLoading, isError, error, refetch } = useGeneralExpenses({ page, per_page: 20 })
  const expenses = getPaginatedItems(data)

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage="ليس لديك صلاحية لعرض المصروفات العامة"
        errorMessage="حدث خطأ في تحميل المصروفات"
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
            <h1 className="text-xl font-bold text-slate-800">المصروفات العامة</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              مصروفات إدارية مدفوعة نقداً أو من البنك — بدون ذمم موردين
            </p>
          </div>
        </div>
        <Can permission={FINANCE_PERMISSIONS.expensesStore}>
          <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
            تسجيل مصروف
          </button>
        </Can>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead>
              <tr className="table-header">
                <th className="table-cell">الرقم</th>
                <th className="table-cell">التصنيف</th>
                <th className="table-cell">الوصف</th>
                <th className="table-cell">المبلغ</th>
                <th className="table-cell">الدفع من</th>
                <th className="table-cell">التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={5} />
              ) : expenses.length === 0 ? (
                <EmptyState title="لا توجد مصروفات عامة" />
              ) : (
                expenses.map((expense) => (
                  <tr key={expense.id} className="table-row">
                    <td className="table-cell font-mono" dir="ltr">
                      {expense.expense_number}
                    </td>
                    <td className="table-cell">{expense.category}</td>
                    <td className="table-cell">{expense.description}</td>
                    <td className="table-cell">
                      {formatInvoiceMoney(expense.amount, expense.currency_code)}
                    </td>
                    <td className="table-cell">
                      {CASH_BANK_LABELS[expense.paid_from as 'cash' | 'bank'] ?? expense.paid_from ?? '—'}
                    </td>
                    <td className="table-cell">{formatInvoiceDate(expense.expense_date)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination meta={data?.meta} onPageChange={setPage} />
      <CreateExpenseDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}

function CreateExpenseDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [category, setCategory] = useState<string>(GENERAL_EXPENSE_CATEGORIES[0])
  const [customCategory, setCustomCategory] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidFrom, setPaidFrom] = useState<'cash' | 'bank'>('bank')
  const [expenseDate, setExpenseDate] = useState(todayIsoDate)
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const { mutate, isPending } = useCreateGeneralExpense()

  const resolvedCategory = category === 'أخرى' ? customCategory.trim() : category

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const confirm = () => {
    const numeric = Number(amount)
    if (!resolvedCategory || !description.trim() || !Number.isFinite(numeric) || numeric <= 0) return
    mutate(
      {
        category: resolvedCategory,
        description: description.trim(),
        amount: numeric,
        paid_from: paidFrom,
        expense_date: expenseDate || undefined,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          setCategory(GENERAL_EXPENSE_CATEGORIES[0])
          setCustomCategory('')
          setDescription('')
          setAmount('')
          setPaidFrom('bank')
          setExpenseDate(todayIsoDate())
          setReference('')
          setNotes('')
          onOpenChange(false)
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>تسجيل مصروف عام</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div>
            <Label htmlFor="expense-category">التصنيف</Label>
            <select
              id="expense-category"
              className="input mt-1 w-full"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {GENERAL_EXPENSE_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          {category === 'أخرى' ? (
            <div>
              <Label htmlFor="expense-custom-category">تصنيف مخصص</Label>
              <input
                id="expense-custom-category"
                className="input mt-1 w-full"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
              />
            </div>
          ) : null}
          <div>
            <Label htmlFor="expense-description">الوصف</Label>
            <input
              id="expense-description"
              className="input mt-1 w-full"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="expense-amount">المبلغ</Label>
            <input
              id="expense-amount"
              type="number"
              min="0.01"
              step="0.01"
              className="input mt-1 w-full"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="expense-paid-from">الدفع من</Label>
            <select
              id="expense-paid-from"
              className="input mt-1 w-full"
              value={paidFrom}
              onChange={(e) => setPaidFrom(e.target.value as 'cash' | 'bank')}
            >
              {(Object.keys(CASH_BANK_LABELS) as Array<'cash' | 'bank'>).map((value) => (
                <option key={value} value={value}>
                  {CASH_BANK_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="expense-date">التاريخ</Label>
            <input
              id="expense-date"
              type="date"
              className="input mt-1 w-full"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="expense-ref">المرجع</Label>
            <input
              id="expense-ref"
              className="input mt-1 w-full"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="expense-notes">ملاحظات</Label>
            <textarea
              id="expense-notes"
              className="input mt-1 min-h-[72px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            إلغاء
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={isPending || !resolvedCategory || !description.trim() || !amount}
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
