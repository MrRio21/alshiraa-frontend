import { formatQty } from '@/features/shipments/utils/shipmentLabels'
import type { TransportOrder } from '../../types/transportOrder.type'
import { tripContainerLabel } from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'

interface TransportTripCargoSummaryProps {
  trip: TransportTrip
  order?: TransportOrder | null
  seaContainer: boolean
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
        <div className="card p-5">
          <h2 className="mb-1 font-semibold text-slate-800">الحاويات</h2>
          <p className="text-sm text-slate-500">لم تُربط حاويات بهذه الرحلة بعد.</p>
        </div>
      )
    }

    return (
      <div className="card p-5">
        <h2 className="mb-3 font-semibold text-slate-800">حاويات الرحلة</h2>
        <div className="flex flex-wrap gap-2">
          {containers.map((container) => (
            <span
              key={container.id}
              className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-sm text-slate-800"
              dir="ltr"
            >
              {tripContainerLabel(container)}
            </span>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="card p-5 space-y-2">
      <h2 className="font-semibold text-slate-800">البضاعة</h2>
      <p className="text-sm text-slate-500">
        هذه الرحلة ليست رحلة حاويات بحرية — تُنقل بضاعة الأمر دون بيان حاويات.
      </p>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-slate-400">الكمية</dt>
          <dd className="font-medium text-slate-800">
            {order?.quantity != null && order.quantity !== '' ? formatQty(order.quantity) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-slate-400">الوزن</dt>
          <dd className="font-medium text-slate-800">
            {order?.weight_kg != null && order.weight_kg !== ''
              ? `${formatQty(order.weight_kg)} كجم`
              : '—'}
          </dd>
        </div>
        {order?.cargo_description ? (
          <div className="col-span-2">
            <dt className="text-slate-400">الوصف</dt>
            <dd className="font-medium text-slate-800">{order.cargo_description}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  )
}
