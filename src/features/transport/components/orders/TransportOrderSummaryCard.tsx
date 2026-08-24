import {
  formatTransportDateTime,
  formatTransportMoney,
  isBelowContractMinimum,
} from '../../utils/transportOrder.helpers'
import { getTransportExecutionTypeLabel } from '../../constants/transportOrder.constants'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import type { TransportOrder } from '../../types/transportOrder.type'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left break-words">{value}</span>
    </div>
  )
}

interface TransportOrderSummaryCardProps {
  order: TransportOrder
}

export function TransportOrderSummaryCard({ order }: TransportOrderSummaryCardProps) {
  const belowFloor = isBelowContractMinimum(order.customer_price, order.contract_minimum_price)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">معلومات عامة</h2>
        <DetailRow
          label="رقم الأمر:"
          value={
            <span dir="ltr" className="font-mono">
              {order.order_number}
            </span>
          }
        />
        <DetailRow
          label="الحالة:"
          value={<TransportOrderStatusBadge status={order.status} label={order.status_label} />}
        />
        <DetailRow label="تاريخ الإنشاء:" value={formatTransportDateTime(order.created_at)} />
        <DetailRow label="آخر تحديث:" value={formatTransportDateTime(order.updated_at)} />
        {order.trips_count != null && (
          <DetailRow label="عدد الرحلات:" value={String(order.trips_count)} />
        )}
        {order.cancellation_reason && (
          <DetailRow label="سبب الإلغاء:" value={order.cancellation_reason} />
        )}
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">الشحنة والطلب</h2>
        <DetailRow
          label="طلب النقل:"
          value={
            order.transport_request ? (
              <a
                href={`/transport/requests/${order.transport_request_id}`}
                className="text-navy-700 hover:underline"
              >
                {order.transport_request.request_number ?? `#${order.transport_request_id}`}
              </a>
            ) : (
              `#${order.transport_request_id}`
            )
          }
        />
        <DetailRow
          label="الشحنة:"
          value={
            <span dir="ltr">
              {order.shipment?.shipment_number ??
                order.shipment?.transaction_number ??
                order.shipment_id ??
                '—'}
            </span>
          }
        />
        <DetailRow
          label="العميل:"
          value={order.client?.name_ar ?? order.client?.name ?? '—'}
        />
        <DetailRow label="فئة البضاعة:" value={order.cargo_category ?? '—'} />
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">المسار</h2>
        <DetailRow label="مدينة التحميل:" value={order.pickup_city?.name_ar ?? '—'} />
        <DetailRow label="مدينة التسليم:" value={order.delivery_city?.name_ar ?? '—'} />
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">التجاري</h2>
        <DetailRow
          label="سعر العميل:"
          value={
            <span className={belowFloor ? 'text-red-600' : undefined}>
              {formatTransportMoney(order.customer_price, order.currency_code)}
              {belowFloor ? ' (أقل من الحد الأدنى)' : ''}
            </span>
          }
        />
        <DetailRow
          label="الحد الأدنى للعقد:"
          value={formatTransportMoney(order.contract_minimum_price, order.currency_code)}
        />
        <DetailRow
          label="العقد:"
          value={order.contract?.contract_number ?? (order.client_contract_id ? `#${order.client_contract_id}` : '—')}
        />
        <DetailRow
          label="نوع التنفيذ:"
          value={
            order.execution_type_label ??
            (order.execution_type ? getTransportExecutionTypeLabel(order.execution_type) : '—')
          }
        />
        {order.notes && <DetailRow label="ملاحظات:" value={order.notes} />}
      </div>
    </div>
  )
}
