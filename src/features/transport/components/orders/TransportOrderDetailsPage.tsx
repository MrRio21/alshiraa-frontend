import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Pencil } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/authStore'
import { useTransportOrder } from '../../hooks/useTransportOrders'
import {
  getTransportOrderAvailableActions,
  isTransportOrderEditable,
} from '../../utils/transportOrder.helpers'
import { TransportOrderSummaryCard } from './TransportOrderSummaryCard'
import { TransportOrderStatusActions } from './TransportOrderStatusActions'
import { TransportOrderBillingCard } from './TransportOrderBillingCard'
import {
  TransportBillingStatusBadge,
  TransportOrderStatusBadge,
} from './TransportOrderStatusBadge'

export function TransportOrderDetailsPage() {
  const { id } = useParams()
  const orderId = id ? parseInt(id, 10) : 0
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: order, isLoading } = useTransportOrder(orderId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!order) {
    return <div className="p-8 text-center text-slate-500">طلب النقل غير موجود</div>
  }

  const permissions = {
    canView: hasPermission('transport-orders.show'),
    canCreate: hasPermission('transport-orders.store'),
    canUpdate: hasPermission('transport-orders.update'),
    canAssign: hasPermission('transport-orders.assign'),
    canCancel: hasPermission('transport-orders.cancel'),
    canViewBilling: hasPermission('transport-orders.show'),
  }
  const actions = getTransportOrderAvailableActions(order, permissions)

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/orders" className="hover:text-navy-700 transition-colors">
              طلبات النقل
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>التفاصيل</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-slate-800" dir="ltr">
              {order.order_number}
            </h1>
            <TransportOrderStatusBadge status={order.status} label={order.status_label} />
            <TransportBillingStatusBadge
              status={order.billing_status}
              label={order.billing_status_label}
            />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            حالة الطلب وجاهزية الفوترة حقول منفصلة — لا يتم إنشاء رحلة تلقائياً عند تعليم الطلب
            جاهزاً.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Can permission="transport-orders.update">
            {actions.canEdit && isTransportOrderEditable(order.status) && (
              <Link to={`/transport/orders/${order.id}/edit`}>
                <Button>
                  <Pencil className="h-4 w-4 ml-2" />
                  تعديل
                </Button>
              </Link>
            )}
          </Can>
          <TransportOrderStatusActions order={order} />
        </div>
      </div>

      <TransportOrderSummaryCard order={order} />

      <Can permission="transport-orders.show">
        <TransportOrderBillingCard order={order} />
      </Can>
    </div>
  )
}
