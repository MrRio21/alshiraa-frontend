import type { ReactNode } from 'react'
import {
  formatPlanningLocationName,
  formatTransportCityName,
  formatTransportDateTime,
  formatTransportMoney,
  isBelowContractMinimum,
} from '../../utils/transportOrder.helpers'
import {
  getTransportExecutionTypeLabel,
  getTransportLocationTypeLabel,
  getTransportOrderSourceLabel,
} from '../../constants/transportOrder.constants'
import { CARGO_CATEGORY_LABELS } from '@/features/contracts/utils/contractLabels'
import type { CargoCategory } from '@/features/contracts/types/contract.type'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import type { TransportOrder, TransportOrderPlanningPoint } from '../../types/transportOrder.type'

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left break-words">{value}</span>
    </div>
  )
}

function cityFromPoint(
  point: TransportOrderPlanningPoint | null | undefined,
  fallbackCity: TransportOrder['pickup_city']
) {
  return formatTransportCityName(point?.city ?? fallbackCity) ?? '—'
}

function locationFromPoint(point: TransportOrderPlanningPoint | null | undefined) {
  const location = point?.location
  if (!location) return null
  const name = formatPlanningLocationName(location)
  const type = getTransportLocationTypeLabel(location.location_type, location.location_type_label)
  return type && type !== '—' && name ? `${name} — ${type}` : name
}

function MapsLink({ url }: { url?: string | null }) {
  const href = url?.trim()
  if (!href) return <span>—</span>
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-navy-700 hover:underline">
      فتح الخريطة
    </a>
  )
}

interface TransportOrderSummaryCardProps {
  order: TransportOrder
}

export function TransportOrderSummaryCard({ order }: TransportOrderSummaryCardProps) {
  const belowFloor = isBelowContractMinimum(order.customer_price, order.contract_minimum_price)
  const pickup = order.pickup
  const delivery = order.delivery
  const pickupUrl = pickup?.location_url ?? order.pickup_location_url
  const deliveryUrl = delivery?.location_url ?? order.location_url
  const receiverName = delivery?.receiver_name ?? order.receiver_name
  const receiverPhone = delivery?.receiver_phone ?? order.receiver_phone
  const containers = order.containers ?? []
  const cargoCategory = order.cargo_category as CargoCategory | undefined
  const transactionNumber =
    order.shipment?.transaction_number ?? order.shipment?.shipment_number ?? order.shipment_id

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
        <DetailRow
          label="مصدر الإنشاء:"
          value={getTransportOrderSourceLabel(order.creation_source)}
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
        <h2 className="font-semibold text-slate-800 mb-2">الشحنة</h2>
        <DetailRow
          label="رقم المعاملة:"
          value={
            <span dir="ltr" className="font-mono">
              {transactionNumber ?? '—'}
            </span>
          }
        />
        <DetailRow label="العميل:" value={order.client?.name_ar ?? order.client?.name ?? '—'} />
        <DetailRow
          label="العميل الفرعي:"
          value={order.sub_client?.name_ar ?? order.sub_client?.name ?? '—'}
        />
        <DetailRow
          label="شكل البضاعة:"
          value={
            (cargoCategory && cargoCategory in CARGO_CATEGORY_LABELS
              ? CARGO_CATEGORY_LABELS[cargoCategory]
              : null) ||
            order.shipment?.cargo_form ||
            order.cargo_category ||
            '—'
          }
        />
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">الاستلام</h2>
        <DetailRow label="المدينة:" value={cityFromPoint(pickup, order.pickup_city)} />
        <DetailRow label="الموقع:" value={locationFromPoint(pickup) ?? '—'} />
        <DetailRow label="الخريطة:" value={<MapsLink url={pickupUrl} />} />
      </div>

      <div className="card p-6 space-y-3">
        <h2 className="font-semibold text-slate-800 mb-2">التسليم</h2>
        <DetailRow label="المدينة:" value={cityFromPoint(delivery, order.delivery_city)} />
        <DetailRow label="الموقع:" value={locationFromPoint(delivery) ?? '—'} />
        <DetailRow label="الخريطة:" value={<MapsLink url={deliveryUrl} />} />
        <DetailRow label="اسم المستلم:" value={receiverName || '—'} />
        <DetailRow
          label="هاتف المستلم:"
          value={receiverPhone ? <span dir="ltr">{receiverPhone}</span> : '—'}
        />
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
          label="نوع التنفيذ:"
          value={
            order.execution_type_label ??
            (order.execution_type ? getTransportExecutionTypeLabel(order.execution_type) : '—')
          }
        />
        {order.notes && <DetailRow label="ملاحظات:" value={order.notes} />}
      </div>

      {containers.length > 0 && (
        <div className="card p-6 space-y-3 lg:col-span-2">
          <h2 className="font-semibold text-slate-800 mb-2">الحاويات في الأمر</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" dir="rtl">
              <thead>
                <tr className="text-slate-400">
                  <th className="pb-2 text-right font-medium">رقم الحاوية</th>
                </tr>
              </thead>
              <tbody>
                {containers.map((container) => (
                  <tr key={container.id} className="border-t border-slate-100">
                    <td className="py-1.5" dir="ltr">
                      {container.container_number || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
