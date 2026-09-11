import { CARGO_FORM_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { CargoForm } from '@/features/shipments/types/shipment.type'
import type { TransportOrder } from '../../types/transportOrder.type'
import { tripContainerLabel } from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'

interface TransportTripCargoSummaryProps {
  trip: TransportTrip
  order?: TransportOrder | null
  seaContainer: boolean
}

function meaningfulQty(value: number | string | null | undefined): string | null {
  if (value == null || value === '') return null
  const numeric = typeof value === 'string' ? Number(value) : value
  if (Number.isNaN(numeric) || numeric === 0) return null
  return numeric.toLocaleString('ar-SA')
}

export function TransportTripCargoSummary({
  trip,
  order,
  seaContainer,
}: TransportTripCargoSummaryProps) {
  if (seaContainer) {
    const containers = trip.containers ?? []
    if (containers.length === 0) {
      return (
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
          <h2 className="text-xs font-medium text-slate-500">الحاويات</h2>
          <p className="mt-1 text-sm text-slate-600">لم تُربط حاويات بهذه الرحلة بعد.</p>
        </div>
      )
    }

    return (
      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
        <h2 className="mb-2 text-xs font-medium text-slate-500">حاويات الرحلة</h2>
        <div className="flex flex-wrap gap-1.5">
          {containers.map((container) => (
            <span
              key={container.id}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-sm text-slate-800"
              dir="ltr"
            >
              {tripContainerLabel(container)}
            </span>
          ))}
        </div>
      </div>
    )
  }

  const cargoForm = order?.shipment?.cargo_form ?? trip.transport_order?.shipment?.cargo_form
  const cargoFormLabel = cargoForm ? CARGO_FORM_LABELS[cargoForm as CargoForm] : null
  const quantity = meaningfulQty(order?.quantity)
  const weight = meaningfulQty(order?.weight_kg)
  const description = order?.cargo_description?.trim() || null

  if (!cargoFormLabel && !quantity && !weight && !description) {
    return null
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 space-y-2">
      <h2 className="text-xs font-medium text-slate-500">البضاعة</h2>
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-2">
        {cargoFormLabel ? (
          <div>
            <dt className="text-[11px] text-slate-400">شكل البضاعة</dt>
            <dd className="font-medium text-slate-800">{cargoFormLabel}</dd>
          </div>
        ) : null}
        {quantity ? (
          <div>
            <dt className="text-[11px] text-slate-400">الكمية</dt>
            <dd className="font-medium text-slate-800">{quantity}</dd>
          </div>
        ) : null}
        {weight ? (
          <div>
            <dt className="text-[11px] text-slate-400">الوزن</dt>
            <dd className="font-medium text-slate-800">{weight} كجم</dd>
          </div>
        ) : null}
        {description ? (
          <div className="col-span-2">
            <dt className="text-[11px] text-slate-400">الوصف</dt>
            <dd className="font-medium text-slate-800">{description}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  )
}
