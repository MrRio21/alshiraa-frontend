import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Plus } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/shipments/hooks/useShipments'
import { useTransportOrder } from '../../hooks/useTransportOrders'
import { TransportOrderSummaryCard } from './TransportOrderSummaryCard'
import { TransportOrderStatusActions } from './TransportOrderStatusActions'
import { TransportOrderBillingReadinessCard } from './TransportOrderBillingReadinessCard'
import { TransportOrderCostBillingCards } from './TransportOrderCostBillingCards'
import { TransportOrderContainersTab } from './TransportOrderContainersTab'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import { TransportOrderTripsSection } from '../trips/TransportOrderTripsSection'
import { TRANSPORT_TRIP_PERMISSIONS } from '../../constants/transportTrip.constants'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'containers', label: 'حاويات الأمر' },
  { id: 'trips', label: 'الرحلات' },
  { id: 'costs', label: 'التكاليف' },
] as const

type TabId = (typeof TABS)[number]['id']

export function TransportOrderDetailsPage() {
  const { id } = useParams()
  const orderId = id ? parseInt(id, 10) : 0
  const [tab, setTab] = useState<TabId>('overview')
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const { data: order, isLoading, isError } = useTransportOrder(orderId)
  const canShowShipment = hasPermission('shipments.show')
  const { data: shipment } = useShipment(
    canShowShipment ? order?.shipment_id ?? undefined : undefined
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError || !order) {
    return <div className="p-8 text-center text-slate-500">أمر النقل غير موجود</div>
  }

  const transactionNumber =
    shipment?.transaction_number ||
    order.shipment?.transaction_number ||
    order.shipment?.shipment_number
  const canCreateTrip =
    order.status === 'ready' || order.status === 'assigned' || order.status === 'in_progress'
  const seaContainer = isSeaContainerCargo(shipment, order)

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/work-queue" className="hover:text-navy-700 transition-colors">
              قائمة عمل النقل
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <Link to="/transport/orders" className="hover:text-navy-700 transition-colors">
              أوامر النقل
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>التفاصيل</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-slate-800" dir="ltr">
              {order.order_number}
            </h1>
            <TransportOrderStatusBadge status={order.status} label={order.status_label} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            رقم المعاملة:{' '}
            <span dir="ltr" className="font-mono text-base font-semibold text-slate-900">
              {transactionNumber ?? (order.shipment_id ? `#${order.shipment_id}` : '—')}
            </span>
          </p>
          {order.status === 'completed' && (
            <p className="mt-1 text-sm text-emerald-800">اكتمل تنفيذ النقل حسب حالة الأمر في النظام.</p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {seaContainer && (
            <Can permission={TRANSPORT_ORDER_PERMISSIONS.show}>
              <Link to={transportContainerWorkspacePath(order.id)}>
                <Button>تشغيل الشحنة</Button>
              </Link>
            </Can>
          )}
          <Link to="/transport/work-queue">
            <Button variant="outline">العودة إلى قائمة العمل</Button>
          </Link>
          {!seaContainer && (
            <Can permission={TRANSPORT_TRIP_PERMISSIONS.store}>
              {canCreateTrip && (
                <Link to={`/transport/orders/${order.id}/trips/create`}>
                  <Button>
                    <Plus className="h-4 w-4 ml-2" />
                    إنشاء رحلة
                  </Button>
                </Link>
              )}
            </Can>
          )}
          <TransportOrderStatusActions order={order} />
        </div>
      </div>

      <TransportOrderBillingReadinessCard
        orderId={order.id}
        enabled
        currencyCode={order.currency_code}
      />

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id
                ? 'border-navy-700 text-navy-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
            {t.id === 'trips' && order.trips_count != null ? ` (${order.trips_count})` : ''}
          </button>
        ))}
      </div>

      {tab === 'overview' && <TransportOrderSummaryCard order={order} />}

      {tab === 'containers' && (
        <Can
          permission="transport-order-containers.index"
          fallback={
            <div className="card p-6 text-sm text-slate-500">
              ليست لديك صلاحية عرض حاويات الأمر.
            </div>
          }
        >
          <TransportOrderContainersTab
            orderId={order.id}
            shipmentId={order.shipment_id}
            enabled
          />
        </Can>
      )}

      {tab === 'trips' && <TransportOrderTripsSection order={order} shipment={shipment} />}

      {tab === 'costs' && (
        <Can
          permission={TRANSPORT_ORDER_PERMISSIONS.costSummary}
          fallback={
            <div className="card p-6 text-sm text-slate-500">
              ليست لديك صلاحية عرض ملخص التكلفة.
            </div>
          }
        >
          <TransportOrderCostBillingCards
            orderId={order.id}
            enabled
            currencyCode={order.currency_code}
          />
        </Can>
      )}
    </div>
  )
}
