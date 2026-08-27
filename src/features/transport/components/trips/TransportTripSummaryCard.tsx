import { Link } from 'react-router-dom'
import {
  formatPlanningPointLabel,
  formatTransportDateTime,
} from '../../utils/transportOrder.helpers'
import { TransportTripStatusBadge } from './TransportTripStatusBadge'
import { TransportOrderStatusBadge } from '../orders/TransportOrderStatusBadge'
import type { TransportTrip } from '../../types/transportTrip.type'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left break-words">{value}</span>
    </div>
  )
}

interface TransportTripSummaryCardProps {
  trip: TransportTrip
}

export function TransportTripSummaryCard({ trip }: TransportTripSummaryCardProps) {
  const order = trip.transport_order
  const transactionNumber = order?.shipment?.transaction_number || order?.shipment?.shipment_number
  const pickup = formatPlanningPointLabel(trip.pickup)
  const delivery = formatPlanningPointLabel(trip.delivery)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="card p-5 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">بيانات الرحلة</h2>
        <DetailRow
          label="رقم الرحلة:"
          value={
            <span dir="ltr" className="font-mono">
              {trip.trip_number}
            </span>
          }
        />
        <DetailRow
          label="حالة الرحلة:"
          value={<TransportTripStatusBadge status={trip.status} label={trip.status_label} />}
        />
        <DetailRow
          label="رقم المعاملة:"
          value={
            <span dir="ltr" className="font-mono">
              {transactionNumber ?? '—'}
            </span>
          }
        />
        <DetailRow
          label="موعد البدء المخطط:"
          value={formatTransportDateTime(trip.planned_start_at)}
        />
        <DetailRow
          label="التحميل المخطط:"
          value={formatTransportDateTime(trip.planned_pickup_at)}
        />
        <DetailRow
          label="التسليم المخطط:"
          value={formatTransportDateTime(trip.planned_delivery_at)}
        />
        {trip.notes && <DetailRow label="ملاحظات:" value={trip.notes} />}
        {trip.cancellation_reason && (
          <DetailRow label="سبب الإلغاء:" value={trip.cancellation_reason} />
        )}
      </div>

      <div className="card p-5 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">الأمر والمسار</h2>
        {order ? (
          <>
            <DetailRow
              label="رقم الأمر:"
              value={
                <Link
                  to={`/transport/orders/${order.id}`}
                  className="text-navy-700 hover:underline"
                  dir="ltr"
                >
                  {order.order_number}
                </Link>
              }
            />
            {order.status && (
              <DetailRow
                label="حالة الأمر:"
                value={<TransportOrderStatusBadge status={order.status} />}
              />
            )}
            <DetailRow
              label="العميل:"
              value={order.client?.name_ar ?? order.client?.name ?? '—'}
            />
          </>
        ) : (
          <DetailRow label="أمر النقل:" value={`#${trip.transport_order_id}`} />
        )}
        <DetailRow label="الاستلام:" value={pickup} />
        <DetailRow label="التسليم:" value={delivery} />
        {(trip.actual_start_at || trip.port_exited_at || trip.delivered_at || trip.completed_at) && (
          <>
            <p className="pt-2 text-xs font-medium text-slate-400">تنفيذ (عرض فقط)</p>
            {trip.actual_start_at && (
              <DetailRow label="بدء فعلي:" value={formatTransportDateTime(trip.actual_start_at)} />
            )}
            {trip.port_exited_at && (
              <DetailRow label="خروج الميناء:" value={formatTransportDateTime(trip.port_exited_at)} />
            )}
            {trip.delivered_at && (
              <DetailRow label="تسليم فعلي:" value={formatTransportDateTime(trip.delivered_at)} />
            )}
            {trip.completed_at && (
              <DetailRow label="اكتمال:" value={formatTransportDateTime(trip.completed_at)} />
            )}
          </>
        )}
      </div>
    </div>
  )
}
