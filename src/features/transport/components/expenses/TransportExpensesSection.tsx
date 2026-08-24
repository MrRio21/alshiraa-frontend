import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_EXPENSE_PERMISSIONS } from '../../constants/transportExpense.constants'
import { TransportExpensesList } from './TransportExpensesList'
import { TransportExpenseFormDialog } from './TransportExpenseFormDialog'
import { TransportExpenseDetailsDialog } from './TransportExpenseDetailsDialog'
import { ApproveTransportExpenseDialog } from './ApproveTransportExpenseDialog'
import type { TransportExpense } from '../../types/transportExpense.type'
import {
  useCancelTransportExpense,
  useDeleteTransportExpense,
} from '../../hooks/useTransportExpenses'

interface TransportExpensesSectionProps {
  tripId: number
  orderId?: number
  enabled?: boolean
}

export function TransportExpensesSection({
  tripId,
  orderId,
  enabled = true,
}: TransportExpensesSectionProps) {
  const [createOpen, setCreateOpen] = useState(false)
  const [editExpense, setEditExpense] = useState<TransportExpense | null>(null)
  const [viewExpense, setViewExpense] = useState<TransportExpense | null>(null)
  const [approveExpense, setApproveExpense] = useState<TransportExpense | null>(null)
  const { mutate: cancelExpense } = useCancelTransportExpense()
  const { mutate: deleteExpense } = useDeleteTransportExpense()

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-semibold text-slate-800">مصروفات الرحلة</h2>
          <p className="text-xs text-slate-500 mt-1">
            المصروفات المعلّقة لا تدخل ملخص التكلفة حتى الاعتماد
          </p>
        </div>
        <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.store}>
          <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 ml-1" />
            إضافة مصروف
          </Button>
        </Can>
      </div>

      <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.index}>
        {enabled ? (
          <TransportExpensesList
            tripId={tripId}
            orderId={orderId}
            enabled={enabled}
            onView={setViewExpense}
            onEdit={setEditExpense}
            onApprove={setApproveExpense}
            onCancel={(expense) => {
              if (confirm('إلغاء المصروف؟')) {
                cancelExpense({ tripId, expenseId: expense.id, orderId })
              }
            }}
            onDelete={(expense) => {
              if (confirm('حذف المصروف؟')) {
                deleteExpense({ tripId, expenseId: expense.id, orderId })
              }
            }}
          />
        ) : null}
      </Can>

      <TransportExpenseFormDialog
        mode="create"
        tripId={tripId}
        orderId={orderId}
        open={createOpen}
        onOpenChange={setCreateOpen}
      />

      <TransportExpenseFormDialog
        key={editExpense ? `edit-${editExpense.id}` : 'edit-closed'}
        mode="edit"
        tripId={tripId}
        orderId={orderId}
        expense={editExpense}
        open={editExpense != null}
        onOpenChange={(open) => {
          if (!open) setEditExpense(null)
        }}
      />

      <TransportExpenseDetailsDialog
        tripId={tripId}
        orderId={orderId}
        expense={viewExpense}
        open={viewExpense != null}
        onOpenChange={(open) => {
          if (!open) setViewExpense(null)
        }}
      />

      <ApproveTransportExpenseDialog
        tripId={tripId}
        orderId={orderId}
        expense={approveExpense}
        open={approveExpense != null}
        onOpenChange={(open) => {
          if (!open) setApproveExpense(null)
        }}
      />
    </div>
  )
}
