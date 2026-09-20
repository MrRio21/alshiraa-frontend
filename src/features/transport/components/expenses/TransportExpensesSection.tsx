import { useState } from 'react'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_EXPENSE_PERMISSIONS } from '../../constants/transportExpense.constants'
import { TransportExpensesList } from './TransportExpensesList'
import { TripFinanceExpensesList } from './TripFinanceExpensesList'
import { TransportExpenseFormDialog } from './TransportExpenseFormDialog'
import { TransportExpenseDetailsDialog } from './TransportExpenseDetailsDialog'
import { ApproveTransportExpenseDialog } from './ApproveTransportExpenseDialog'
import { CancelTransportExpenseDialog } from './CancelTransportExpenseDialog'
import { DeleteTransportExpenseDialog } from './DeleteTransportExpenseDialog'
import { TransportTripExpenseFormGate } from './TransportTripExpenseForm'
import type { TransportExpense } from '../../types/transportExpense.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface TransportExpensesSectionProps {
  trip: Pick<TransportTrip, 'id' | 'execution_mode' | 'execution_type'>
  orderId?: number
  currencyCode?: string | null
  enabled?: boolean
}

export function TransportExpensesSection({
  trip,
  orderId,
  currencyCode,
  enabled = true,
}: TransportExpensesSectionProps) {
  const [editExpense, setEditExpense] = useState<TransportExpense | null>(null)
  const [viewExpense, setViewExpense] = useState<TransportExpense | null>(null)
  const [approveExpense, setApproveExpense] = useState<TransportExpense | null>(null)
  const [cancelExpense, setCancelExpense] = useState<TransportExpense | null>(null)
  const [deleteExpense, setDeleteExpense] = useState<TransportExpense | null>(null)

  return (
    <div className="space-y-4" data-testid="trip-expenses-tab">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-semibold text-slate-800">{t('مصروفات الرحلة')}</h2>
        <p className="mt-1 text-xs text-slate-500">
          {t('أضف المصروفات من هذا التبويب بعد تشغيل الحركة. يمكنك إرفاق فاتورة أو إيصال مع كل مصروف.')}
        </p>
      </div>

      <TransportTripExpenseFormGate
        trip={trip}
        orderId={orderId}
        currencyCode={currencyCode}
        enabled={enabled}
      />

      <Can
        permission={TRANSPORT_EXPENSE_PERMISSIONS.index}
        fallback={
          <div className="rounded-md border border-dashed border-slate-200 p-6 text-sm text-slate-500">
            {t('ليست لديك صلاحية عرض مصروفات الرحلة.')}
          </div>
        }
      >
        {enabled ? (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-800">{t('سجل المصروفات')}</h3>
            <TripFinanceExpensesList
              tripId={trip.id}
              currencyCode={currencyCode}
              enabled={enabled}
              onSelect={setViewExpense}
            />
            <details className="rounded-xl border border-slate-200 bg-slate-50/60">
              <summary className="cursor-pointer list-none px-3 py-2 text-xs font-medium text-slate-500 marker:content-none [&::-webkit-details-marker]:hidden">
                {t('إدارة تفصيلية')}
              </summary>
              <div className="border-t border-slate-200 bg-white p-3">
                <TransportExpensesList
                  tripId={trip.id}
                  orderId={orderId}
                  enabled={enabled}
                  onView={setViewExpense}
                  onEdit={setEditExpense}
                  onApprove={setApproveExpense}
                  onCancel={setCancelExpense}
                  onDelete={setDeleteExpense}
                />
              </div>
            </details>
          </div>
        ) : null}
      </Can>

      <TransportExpenseFormDialog
        key={editExpense ? `edit-${editExpense.id}` : 'edit-closed'}
        mode="edit"
        tripId={trip.id}
        orderId={orderId}
        expense={editExpense}
        open={editExpense != null}
        onOpenChange={(open) => {
          if (!open) setEditExpense(null)
        }}
      />

      <TransportExpenseDetailsDialog
        tripId={trip.id}
        orderId={orderId}
        expense={viewExpense}
        open={viewExpense != null}
        onOpenChange={(open) => {
          if (!open) setViewExpense(null)
        }}
      />

      <ApproveTransportExpenseDialog
        tripId={trip.id}
        orderId={orderId}
        expense={approveExpense}
        open={approveExpense != null}
        onOpenChange={(open) => {
          if (!open) setApproveExpense(null)
        }}
      />

      <CancelTransportExpenseDialog
        tripId={trip.id}
        orderId={orderId}
        expense={cancelExpense}
        open={cancelExpense != null}
        onOpenChange={(open) => {
          if (!open) setCancelExpense(null)
        }}
      />

      <DeleteTransportExpenseDialog
        tripId={trip.id}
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
