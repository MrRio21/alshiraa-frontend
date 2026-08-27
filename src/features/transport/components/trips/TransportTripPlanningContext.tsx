import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  CARGO_FORM_LABELS,
  SHIPMENT_MODE_LABELS,
  formatQty,
} from '@/features/shipments/utils/shipmentLabels'
import type { CargoForm, Shipment, ShipmentMode } from '@/features/shipments/types/shipment.type'
import { CARGO_CATEGORY_LABELS } from '@/features/contracts/utils/contractLabels'
import type { CargoCategory } from '@/features/contracts/types/contract.type'
import {
  formatPlanningPointLabel,
  formatTransportCityName,
} from '../../utils/transportOrder.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'

interface TransportTripPlanningContextProps {
  order: TransportOrder
  shipment?: Shipment | null
}

function modeLabel(mode?: string | null): string | null {
  if (!mode) return null
  return SHIPMENT_MODE_LABELS[mode as ShipmentMode] ?? mode
}

function cargoFormLabel(form?: string | null, category?: string | null): string | null {
  if (form) return CARGO_FORM_LABELS[form as CargoForm] ?? form
  if (category && category in CARGO_CATEGORY_LABELS) {
    return CARGO_CATEGORY_LABELS[category as CargoCategory]
  }
  return category || null
}

function ContextItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-400">{label}</p>
      <div className="mt-0.5 text-sm font-medium text-slate-800 break-words">{value || '—'}</div>
    </div>
  )
}

export function TransportTripPlanningContext({
  order,
  shipment,
}: TransportTripPlanningContextProps) {
  const transactionNumber =
    shipment?.transaction_number ||
    order.shipment?.transaction_number ||
    order.shipment?.shipment_number
  const cargoForm = shipment?.cargo_form ?? order.shipment?.cargo_form
  const shipmentMode = shipment?.shipment_mode ?? order.shipment?.shipment_mode
  const pickupLabel = formatPlanningPointLabel(order.pickup, order.pickup_city)
  const deliveryLabel = formatPlanningPointLabel(order.delivery, order.delivery_city)
  const pickupCity = formatTransportCityName(order.pickup?.city ?? order.pickup_city)
  const deliveryCity = formatTransportCityName(order.delivery?.city ?? order.delivery_city)

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
        <div>
          <p className="text-xs text-slate-500">رقم المعاملة</p>
          <p className="text-xl font-bold tracking-wide text-slate-900" dir="ltr">
            {transactionNumber || (order.shipment_id ? `#${order.shipment_id}` : '—')}
          </p>
        </div>
        <div className="text-left">
          <p className="text-xs text-slate-500">أمر النقل</p>
          <Link
            to={`/transport/orders/${order.id}`}
            className="font-mono text-sm font-semibold text-navy-700 hover:underline"
            dir="ltr"
          >
            {order.order_number}
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <ContextItem
          label="العميل"
          value={order.client?.name_ar ?? order.client?.name}
        />
        <ContextItem
          label="شكل البضاعة"
          value={cargoFormLabel(cargoForm, order.cargo_category)}
        />
        <ContextItem label="وسيلة الشحن" value={modeLabel(shipmentMode)} />
        <ContextItem
          label="الاستلام"
          value={pickupLabel !== '—' ? pickupLabel : pickupCity}
        />
        <ContextItem
          label="التسليم"
          value={deliveryLabel !== '—' ? deliveryLabel : deliveryCity}
        />
        {!cargoForm || cargoForm !== 'container' ? (
          <>
            <ContextItem
              label="الكمية"
              value={
                order.quantity != null && order.quantity !== ''
                  ? formatQty(order.quantity)
                  : null
              }
            />
            <ContextItem
              label="الوزن"
              value={
                order.weight_kg != null && order.weight_kg !== ''
                  ? `${formatQty(order.weight_kg)} كجم`
                  : null
              }
            />
          </>
        ) : null}
        {order.cargo_description ? (
          <div className="sm:col-span-2 lg:col-span-3">
            <ContextItem label="وصف البضاعة" value={order.cargo_description} />
          </div>
        ) : null}
      </div>
    </section>
  )
}
