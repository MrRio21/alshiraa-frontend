import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Loader2, MoreHorizontal, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_WORK_QUEUE_PERMISSIONS } from '../../constants/transportWorkQueue.constants'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportOrderDailyPath } from '../../utils/containerWorkspace.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { TransportWorkQueueItem } from '../../types/transportWorkQueue.type'
import type { WorkQueueStage } from './workQueuePresentation'
import { t } from '@/i18n/t'

interface WorkQueueItemActionsProps {
  item: TransportWorkQueueItem
  activeOrder: TransportOrder | null
  isOrderLookupLoading: boolean
  stage: WorkQueueStage
  isStarting: boolean
  onStartWorking: () => void
}

export function WorkQueueItemActions({
  item,
  activeOrder,
  isOrderLookupLoading,
  stage,
  isStarting,
  onStartWorking,
}: WorkQueueItemActionsProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canStartWorking = item.transport_status === 'new'
  const canMarkWorking = hasPermission(TRANSPORT_WORK_QUEUE_PERMISSIONS.markWorking)
  const canCreateOrder = hasPermission(TRANSPORT_ORDER_PERMISSIONS.store)
  const canShowOrder = hasPermission(TRANSPORT_ORDER_PERMISSIONS.show)
  const canShowShipment = hasPermission('shipments.show')
  const seaContainer = isSeaContainerCargo(null, null, item)
  const dailyPath = activeOrder ? transportOrderDailyPath(activeOrder.id, seaContainer) : null
  const isCompleted = stage === 'completed'

  let primary: ReactNode = null

  if (isOrderLookupLoading) {
    primary = (
      <span className="inline-flex h-7 w-7 items-center justify-center text-slate-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      </span>
    )
  } else if (!isCompleted && stage === 'new' && canCreateOrder) {
    primary = (
      <Link
        to={`/transport/work-queue/${item.shipment_id}/create-order`}
        className="btn-primary btn-sm whitespace-nowrap"
      >
        
        {t('بدء تشغيل النقل')}
      </Link>
    )
  } else if (!isCompleted && stage === 'new' && canMarkWorking) {
    primary = (
      <button
        type="button"
        className="btn-primary btn-sm whitespace-nowrap"
        disabled={isStarting}
        onClick={onStartWorking}
      >
        {isStarting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
        
        {t('بدء العمل')}
      </button>
    )
  } else if (!isCompleted && activeOrder && canShowOrder && seaContainer) {
    primary = (
      <Link to={dailyPath!} className="btn-primary btn-sm whitespace-nowrap">
        {stage === 'working' ? t('متابعة التشغيل') : t('تشغيل الحاويات')}
      </Link>
    )
  } else if (!isCompleted && activeOrder && canShowOrder) {
    primary = (
      <Link to={dailyPath!} className="btn-primary btn-sm whitespace-nowrap">
        
        {t('فتح أمر النقل')}
      </Link>
    )
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {primary}
      <OverflowMenu
        shipmentId={item.shipment_id}
        orderId={activeOrder?.id}
        canShowShipment={canShowShipment}
        canShowOrder={canShowOrder && Boolean(activeOrder)}
        canMarkWorking={canStartWorking && canMarkWorking && !isCompleted && canCreateOrder}
        isStarting={isStarting}
        onStartWorking={onStartWorking}
      />
    </div>
  )
}

function OverflowMenu({
  shipmentId,
  orderId,
  canShowShipment,
  canShowOrder,
  canMarkWorking,
  isStarting,
  onStartWorking,
}: {
  shipmentId: number
  orderId?: number
  canShowShipment: boolean
  canShowOrder: boolean
  canMarkWorking: boolean
  isStarting: boolean
  onStartWorking: () => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handlePointer(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const hasItems = canShowShipment || canShowOrder || canMarkWorking
  if (!hasItems) return null

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        aria-label={t('المزيد')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute start-0 top-full z-30 mt-1 min-w-[11rem] rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {canShowShipment && (
            <Link
              role="menuitem"
              to={`/shipments/${shipmentId}`}
              className="block px-3 py-1.5 text-start text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => setOpen(false)}
            >
              
              {t('تفاصيل الشحنة')}
            </Link>
          )}
          {canShowOrder && orderId != null && (
            <Link
              role="menuitem"
              to={`/transport/orders/${orderId}`}
              className="block px-3 py-1.5 text-start text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => setOpen(false)}
            >
              
              {t('تفاصيل أمر النقل')}
            </Link>
          )}
          {canMarkWorking && (
            <button
              type="button"
              role="menuitem"
              className="block w-full px-3 py-1.5 text-start text-sm text-slate-700 hover:bg-slate-50 disabled:text-slate-400"
              disabled={isStarting}
              onClick={() => {
                onStartWorking()
                setOpen(false)
              }}
            >
              {isStarting ? t('جاري البدء…') : t('بدء العمل')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
