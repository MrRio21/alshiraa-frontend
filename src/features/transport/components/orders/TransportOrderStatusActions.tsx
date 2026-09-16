import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { useMarkTransportOrderReady } from '../../hooks/useTransportOrders'
import {
  getTransportOrderAvailableActions,
  type TransportOrderActionPermissions,
} from '../../utils/transportOrder.helpers'
import { CancelTransportOrderDialog } from './CancelTransportOrderDialog'
import type { TransportOrder } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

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
  }
}

export function TransportOrderStatusActions({
  order,
  layout = 'inline',
}: TransportOrderStatusActionsProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const actions = getTransportOrderAvailableActions(order, buildPermissions(hasPermission))
  const { mutate: markReady, isPending: isMarkingReady } = useMarkTransportOrderReady()

  const [cancelOpen, setCancelOpen] = useState(false)

  const handleMarkReady = () => {
    if (!confirm(t('تعليم الأمر جاهزاً لإنشاء الرحلات؟'))) return
    markReady({ id: order.id })
  }

  const hasAnyAction = actions.canMarkReady || actions.canCancel
  if (!hasAnyAction) return null

  const containerClass =
    layout === 'stack' ? 'flex flex-col gap-2' : 'flex flex-wrap items-center gap-2'

  return (
    <>
      <div className={containerClass}>
        <Can permission="transport-orders.update">
          {actions.canMarkReady && (
            <Button type="button" size="sm" onClick={handleMarkReady} disabled={isMarkingReady}>
              {isMarkingReady ? t('جارٍ التنفيذ...') : t('تعليم جاهز')}
            </Button>
          )}
        </Can>

        <Can permission="transport-orders.cancel">
          {actions.canCancel && (
            <Button type="button" variant="outline" size="sm" onClick={() => setCancelOpen(true)}>
              
              {t('إلغاء الأمر')}
            </Button>
          )}
        </Can>
      </div>

      <CancelTransportOrderDialog
        order={order}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
      />
    </>
  )
}
