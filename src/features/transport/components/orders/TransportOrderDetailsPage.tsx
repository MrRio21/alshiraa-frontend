import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Plus } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useTransportOrder } from '../../hooks/useTransportOrders'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import { TransportOrderSummaryCard } from './TransportOrderSummaryCard'
import { TransportOrderStatusActions } from './TransportOrderStatusActions'
import { TransportOrderCostBillingCards } from './TransportOrderCostBillingCards'
import { TransportOrderContainersTab } from './TransportOrderContainersTab'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import { TransportTripStatusBadge } from '../trips/TransportTripStatusBadge'

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'containers', label: 'الحاويات' },
  { id: 'trip', label: 'الرحلة' },
  { id: 'costs', label: 'التكاليف والفوترة' },
] as const

type TabId = (typeof TABS)[number]['id']

export function TransportOrderDetailsPage() {
  const { id } = useParams()
  const orderId = id ? parseInt(id, 10) : 0
  const [tab, setTab] = useState<TabId>('overview')
  const { data: order, isLoading } = useTransportOrder(orderId)

  const tripsQuery = useTransportTrips(
    { transport_order_id: orderId, per_page: 50 },
    tab === 'trip' && orderId > 0
  )
  const trips = getPaginatedItems(tripsQuery.data)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!order) {
    return <div className="p-8 text-center text-slate-500">أمر النقل غير موجود</div>
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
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
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Can permission="transport-trips.store">
            {(order.status === 'ready' ||
              order.status === 'assigned' ||
              order.status === 'in_progress') && (
              <Link to={`/transport/orders/${order.id}/trips/create`}>
                <Button variant="outline">
                  <Plus className="h-4 w-4 ml-2" />
                  إنشاء رحلة
                </Button>
              </Link>
            )}
          </Can>
          <TransportOrderStatusActions order={order} />
        </div>
      </div>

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
          </button>
        ))}
      </div>

      {tab === 'overview' && <TransportOrderSummaryCard order={order} />}

      {tab === 'containers' && (
        <Can permission="transport-order-containers.index">
          <TransportOrderContainersTab
            orderId={order.id}
            shipmentId={order.shipment_id}
            enabled
          />
        </Can>
      )}

      {tab === 'trip' && (
        <div className="space-y-3">
          {tripsQuery.isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
          ) : trips.length === 0 ? (
            <p className="text-sm text-slate-500">لا توجد رحلات لهذا الأمر</p>
          ) : (
            <div className="table-container">
              <table className="w-full" dir="rtl">
                <thead className="table-header">
                  <tr>
                    <th className="table-header-cell">الرحلة</th>
                    <th className="table-header-cell">الحالة</th>
                    <th className="table-header-cell">السائق</th>
                    <th className="table-header-cell">المركبة</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map((trip) => (
                    <tr key={trip.id} className="table-row">
                      <td className="table-cell">
                        <Link
                          to={`/transport/trips/${trip.id}`}
                          className="text-navy-700 hover:underline font-mono"
                          dir="ltr"
                        >
                          {trip.trip_number}
                        </Link>
                      </td>
                      <td className="table-cell">
                        <TransportTripStatusBadge
                          status={trip.status}
                          label={trip.status_label}
                        />
                      </td>
                      <td className="table-cell">
                        {trip.driver?.name_ar ?? trip.driver?.name ?? '—'}
                      </td>
                      <td className="table-cell" dir="ltr">
                        {trip.vehicle?.plate_number ?? trip.vehicle?.vehicle_code ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'costs' && (
        <TransportOrderCostBillingCards
          orderId={order.id}
          enabled
          currencyCode={order.currency_code}
        />
      )}
    </div>
  )
}
