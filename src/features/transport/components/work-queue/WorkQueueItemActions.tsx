import { Loader2, Play, Plus, Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_WORK_QUEUE_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { useActiveTransportOrderForShipment } from '../../hooks/useTransportOrders'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'

interface WorkQueueItemActionsProps {
  item: TransportWorkQueueItem
  isStarting: boolean
  onStartWorking: () => void
}

export function WorkQueueItemActions({
  item,
  isStarting,
  onStartWorking,
}: WorkQueueItemActionsProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canStartWorking = item.transport_status === 'new'
  const canLookupOrder = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const canMarkWorking = hasPermission(TRANSPORT_WORK_QUEUE_PERMISSIONS.markWorking)
  const emphasizeStart = canStartWorking && canMarkWorking
  const { activeOrder, isLoading: isOrderLookupLoading } = useActiveTransportOrderForShipment(
    item.shipment_id,
    canLookupOrder
  )
  const seaContainer = isSeaContainerCargo(null, null, item)
  const nonSeaOrderClass = emphasizeStart ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {canStartWorking && (
        <Can permission={TRANSPORT_WORK_QUEUE_PERMISSIONS.markWorking}>
          <button
            type="button"
            className={seaContainer ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
            disabled={isStarting}
            onClick={onStartWorking}
          >
            {isStarting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            بدء العمل
          </button>
        </Can>
      )}

      {isOrderLookupLoading ? (
        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        </span>
      ) : activeOrder ? (
        seaContainer ? (
          <>
            <Can permission={TRANSPORT_ORDER_PERMISSIONS.show}>
              <Link
                to={transportContainerWorkspacePath(activeOrder.id)}
                className="btn-primary btn-sm"
              >
                تشغيل الحاويات
              </Link>
            </Can>
            <Can permission={TRANSPORT_ORDER_PERMISSIONS.show}>
              <Link
                to={`/transport/orders/${activeOrder.id}`}
                className="text-[11px] font-medium text-slate-500 hover:text-navy-700 hover:underline"
              >
                تفاصيل الأمر
              </Link>
            </Can>
          </>
        ) : (
          <Can permission={TRANSPORT_ORDER_PERMISSIONS.show}>
            <Link to={`/transport/orders/${activeOrder.id}`} className={nonSeaOrderClass}>
              <Eye className="h-3.5 w-3.5" />
              فتح أمر النقل
            </Link>
          </Can>
        )
      ) : (
        <Can permission={TRANSPORT_ORDER_PERMISSIONS.store}>
          <Link
            to={`/transport/work-queue/${item.shipment_id}/create-order`}
            className={seaContainer ? 'btn-primary btn-sm' : nonSeaOrderClass}
          >
            <Plus className="h-3.5 w-3.5" />
            {seaContainer ? 'بدء تشغيل النقل' : 'إنشاء أمر نقل'}
          </Link>
        </Can>
      )}
    </div>
  )
}
