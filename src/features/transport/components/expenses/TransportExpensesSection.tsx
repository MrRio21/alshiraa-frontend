import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_EXPENSE_PERMISSIONS } from '../../constants/transportExpense.constants'
import { TransportExpensesList } from './TransportExpensesList'
import { TransportExpenseFormDialog } from './TransportExpenseFormDialog'
import { TransportExpenseDetailsDialog } from './TransportExpenseDetailsDialog'
import { ApproveTransportExpenseDialog } from './ApproveTransportExpenseDialog'
import { CancelTransportExpenseDialog } from './CancelTransportExpenseDialog'
import { DeleteTransportExpenseDialog } from './DeleteTransportExpenseDialog'
import type { TransportExpense } from '../../types/transportExpense.type'
import { t } from '@/i18n/t'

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
  const [cancelExpense, setCancelExpense] = useState<TransportExpense | null>(null)
  const [deleteExpense, setDeleteExpense] = useState<TransportExpense | null>(null)

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-semibold text-slate-800">{t('مصروفات الرحلة')}</h2>
          <p className="text-xs text-slate-500 mt-1">
            
            {t('المصروف قيد المراجعة يمنع جاهزية الفوترة حتى الاعتماد أو الإلغاء. التكلفة التشغيلية تعتمد على المصروفات المعتمدة فقط.')}
          </p>
        </div>
        <Can permission={TRANSPORT_EXPENSE_PERMISSIONS.store}>
          <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 ms-1" />
            
            {t('إضافة مصروف')}
          </Button>
        </Can>
      </div>

      <Can
        permission={TRANSPORT_EXPENSE_PERMISSIONS.index}
        fallback={
          <div className="rounded-md border border-dashed border-slate-200 p-6 text-sm text-slate-500">
            
            {t('ليست لديك صلاحية عرض مصروفات الرحلة.')}
          </div>
        }
      >
        {enabled ? (
          <TransportExpensesList
            tripId={tripId}
            orderId={orderId}
            enabled={enabled}
            onView={setViewExpense}
            onEdit={setEditExpense}
            onApprove={setApproveExpense}
            onCancel={setCancelExpense}
            onDelete={setDeleteExpense}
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

      <CancelTransportExpenseDialog
        tripId={tripId}
        orderId={orderId}
        expense={cancelExpense}
        open={cancelExpense != null}
        onOpenChange={(open) => {
          if (!open) setCancelExpense(null)
        }}
      />

      <DeleteTransportExpenseDialog
        tripId={tripId}
        orderId={orderId}
        expense={deleteExpense}
        open={deleteExpense != null}
        onOpenChange={(open) => {
          if (!open) setDeleteExpense(null)
        }}
      />
    </div>
  )
}
