import {
  formatTransportDateTime,
  formatTransportMoney,
  extractCancellationReason,
} from '../../utils/transportOrder.helpers'
import {
  getTransportExecutionTypeLabel,
  getTransportOrderPriorityLabel,
  getTransportScopeLabel,
} from '../../constants/transportOrder.constants'
import {
  TransportBillingStatusBadge,
  TransportOrderStatusBadge,
} from './TransportOrderStatusBadge'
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
  const cancellationReason = extractCancellationReason(order.notes)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">معلومات عامة</h2>
        <DetailRow
          label="رقم الطلب:"
          value={
            <span dir="ltr" className="font-mono">
              {order.order_number}
            </span>
          }
        />
        <DetailRow
          label="حالة الطلب:"
          value={<TransportOrderStatusBadge status={order.status} label={order.status_label} />}
        />
        <DetailRow
          label="جاهزية الفوترة:"
          value={
            <TransportBillingStatusBadge
              status={order.billing_status}
              label={order.billing_status_label}
            />
          }
        />
        <DetailRow label="تاريخ الإنشاء:" value={formatTransportDateTime(order.created_at)} />
        <DetailRow label="آخر تحديث:" value={formatTransportDateTime(order.updated_at)} />
        <DetailRow label="المسؤول الداخلي:" value={order.assigned_to_user?.name ?? '—'} />
        {order.trips_count != null && (
          <DetailRow label="عدد الرحلات:" value={String(order.trips_count)} />
        )}
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">الشحنة والعميل</h2>
        <DetailRow
          label="مرجع الشحنة:"
          value={
            <span dir="ltr">{order.shipment?.transaction_number ?? order.shipment_id}</span>
          }
        />
        <DetailRow
          label="رقم BL:"
          value={<span dir="ltr">{order.shipment?.bl_number ?? '—'}</span>}
        />
        <DetailRow
          label="الحاوية:"
          value={<span dir="ltr">{order.container?.container_number ?? '—'}</span>}
        />
        <DetailRow label="العميل:" value={order.client?.name ?? '—'} />
        <DetailRow label="العميل الفرعي:" value={order.sub_client?.name ?? '—'} />
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">المسار</h2>
        <DetailRow label="موقع التحميل:" value={order.pickup_location?.name ?? '—'} />
        <DetailRow label="موقع التسليم:" value={order.delivery_location?.name ?? '—'} />
        <DetailRow
          label="موعد التحميل:"
          value={formatTransportDateTime(order.required_pickup_at)}
        />
        <DetailRow
          label="موعد التسليم:"
          value={formatTransportDateTime(order.required_delivery_at)}
        />
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">التجاري والتشغيل</h2>
        <DetailRow
          label="سعر العميل:"
          value={formatTransportMoney(order.customer_price, order.currency_code)}
        />
        <DetailRow
          label="نوع التنفيذ:"
          value={order.execution_type_label ?? getTransportExecutionTypeLabel(order.execution_type)}
        />
        <DetailRow
          label="نطاق النقل:"
          value={order.transport_scope_label ?? getTransportScopeLabel(order.transport_scope)}
        />
        <DetailRow
          label="الأولوية:"
          value={order.priority_label ?? getTransportOrderPriorityLabel(order.priority)}
        />
        <DetailRow label="وصف الشحنة:" value={order.cargo_description ?? '—'} />
        <DetailRow label="المستلم:" value={order.receiver_name ?? '—'} />
        <DetailRow
          label="هاتف المستلم:"
          value={<span dir="ltr">{order.receiver_phone ?? '—'}</span>}
        />
        {cancellationReason && (
          <DetailRow label="سبب الإلغاء:" value={cancellationReason} />
        )}
        {order.instructions && <DetailRow label="التعليمات:" value={order.instructions} />}
        {order.notes && !cancellationReason && <DetailRow label="ملاحظات:" value={order.notes} />}
      </div>
    </div>
  )
}
