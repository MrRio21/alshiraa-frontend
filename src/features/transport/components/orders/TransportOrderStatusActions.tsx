import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import {
  useEvaluateTransportOrderBillingReadiness,
  useMarkTransportOrderReady,
} from '../../hooks/useTransportOrders'
import {
  getTransportOrderAvailableActions,
  type TransportOrderActionPermissions,
} from '../../utils/transportOrder.helpers'
import { AssignResponsibleUserDialog } from './AssignResponsibleUserDialog'
import { CancelTransportOrderDialog } from './CancelTransportOrderDialog'
import type { TransportOrder } from '../../types/transportOrder.type'

interface TransportOrderStatusActionsProps {
  order: TransportOrder
  layout?: 'inline' | 'stack'
}

function buildPermissions(hasPermission: (permission: string) => boolean): TransportOrderActionPermissions {
  return {
    canView: hasPermission('transport-orders.show'),
    canCreate: hasPermission('transport-orders.store'),
    canUpdate: hasPermission('transport-orders.update'),
    canAssign: hasPermission('transport-orders.assign'),
    canCancel: hasPermission('transport-orders.cancel'),
    canViewBilling: hasPermission('transport-orders.show'),
  }
}

export function TransportOrderStatusActions({
  order,
  layout = 'inline',
}: TransportOrderStatusActionsProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const actions = getTransportOrderAvailableActions(order, buildPermissions(hasPermission))
  const { mutate: markReady, isPending: isMarkingReady } = useMarkTransportOrderReady()
  const { mutate: evaluateBilling, isPending: isEvaluating } =
    useEvaluateTransportOrderBillingReadiness()

  const [assignOpen, setAssignOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)

  const handleMarkReady = () => {
    if (
      !confirm(
        'سيتم تعليم الطلب جاهزاً لإنشاء الرحلات لاحقاً. لن يتم إنشاء رحلة تلقائياً. هل تريد المتابعة؟'
      )
    ) {
      return
    }
    markReady({ id: order.id })
  }

  const hasAnyAction =
    actions.canEdit ||
    actions.canMarkReady ||
    actions.canAssign ||
    actions.canCancel ||
    actions.canEvaluateBilling

  if (!hasAnyAction) return null

  const containerClass =
    layout === 'stack' ? 'flex flex-col gap-2' : 'flex flex-wrap items-center gap-2'

  return (
    <>
      <div className={containerClass}>
        <Can permission="transport-orders.update">
          {actions.canMarkReady && (
            <Button type="button" onClick={handleMarkReady} disabled={isMarkingReady}>
              {isMarkingReady ? 'جارٍ التنفيذ...' : 'تعليم جاهز'}
            </Button>
          )}
        </Can>

        <Can permission="transport-orders.assign">
          {actions.canAssign && (
            <Button type="button" variant="outline" onClick={() => setAssignOpen(true)}>
              تعيين المسؤول
            </Button>
          )}
        </Can>

        <Can permission="transport-orders.cancel">
          {actions.canCancel && (
            <Button type="button" variant="destructive" onClick={() => setCancelOpen(true)}>
              إلغاء الطلب
            </Button>
          )}
        </Can>

        <Can permission="transport-orders.update">
          {actions.canEvaluateBilling && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => evaluateBilling(order.id)}
              disabled={isEvaluating}
            >
              {isEvaluating ? 'جارٍ التقييم...' : 'تقييم جاهزية الفوترة'}
            </Button>
          )}
        </Can>
      </div>

      {actions.canAssign && (
        <AssignResponsibleUserDialog
          order={order}
          open={assignOpen}
          onOpenChange={setAssignOpen}
        />
      )}

      {actions.canCancel && (
        <CancelTransportOrderDialog order={order} open={cancelOpen} onOpenChange={setCancelOpen} />
      )}
    </>
  )
}
