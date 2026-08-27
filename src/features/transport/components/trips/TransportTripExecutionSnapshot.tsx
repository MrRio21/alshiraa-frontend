import { Link } from 'react-router-dom'
import {
  formatPlanningPointLabel,
  formatTransportDateTime,
} from '../../utils/transportOrder.helpers'
import {
  formatDepartureDelay,
  formatDriverLabel,
  formatVehicleLabel,
  isPickupPort,
  tripContainerLabel,
} from '../../utils/transportTrip.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { TransportTrip } from '../../types/transportTrip.type'

interface TransportTripExecutionSnapshotProps {
  trip: TransportTrip
  order?: TransportOrder | null
  seaContainer: boolean
  expectedDepartureAt?: string | null
}

function Fact({
  label,
  value,
  hint,
}: {
  label: string
  value: React.ReactNode
  hint?: string
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-400">{label}</p>
      <div className="mt-0.5 text-sm font-semibold text-slate-900 break-words">{value}</div>
      {hint ? <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p> : null}
    </div>
  )
}

function mapsHref(url?: string | null): string | null {
  const trimmed = url?.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.toString()
  } catch {
    return null
  }
  return null
}

export function TransportTripExecutionSnapshot({
  trip,
  order,
  seaContainer,
  expectedDepartureAt,
}: TransportTripExecutionSnapshotProps) {
  const pickup = formatPlanningPointLabel(trip.pickup ?? order?.pickup, order?.pickup_city)
  const delivery = formatPlanningPointLabel(
    trip.delivery ?? order?.delivery,
    order?.delivery_city
  )
  const pickupUrl = mapsHref(trip.pickup?.location_url ?? order?.pickup?.location_url)
  const deliveryUrl = mapsHref(trip.delivery?.location_url ?? order?.delivery?.location_url)
  const delay = formatDepartureDelay(trip.departure_delay_minutes)
  const portPickup = isPickupPort(trip)
  const containers = trip.containers ?? []
  const cargoLabel = seaContainer
    ? containers.length > 0
      ? containers.map((container) => tripContainerLabel(container)).join(' · ')
      : 'بدون حاويات'
    : 'بضاعة عامة / جوي / سائب'

  const delayClass =
    delay?.tone === 'delayed'
      ? 'text-red-700'
      : delay?.tone === 'early'
        ? 'text-emerald-700'
        : 'text-slate-800'

  return (
    <section className="card overflow-hidden">
      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <Fact
          label="السائق"
          value={
            trip.driver
              ? formatDriverLabel({
                  driver_code: trip.driver.driver_code,
                  name: trip.driver.name_ar ?? trip.driver.name,
                  phone: trip.driver.phone,
                })
              : 'غير معيّن'
          }
        />
        <Fact
          label="المركبة"
          value={
            trip.vehicle ? (
              <span dir="ltr">
                {formatVehicleLabel({
                  vehicle_code: trip.vehicle.vehicle_code,
                  plate_number: trip.vehicle.plate_number,
                })}
              </span>
            ) : (
              'غير معيّنة'
            )
          }
        />
        <Fact
          label={seaContainer ? 'الحاويات' : 'البضاعة'}
          value={
            seaContainer ? (
              <span dir="ltr" className={containers.length === 0 ? 'text-amber-800' : undefined}>
                {cargoLabel}
              </span>
            ) : (
              cargoLabel
            )
          }
        />
        <Fact
          label="الاستلام"
          value={
            pickupUrl ? (
              <a href={pickupUrl} target="_blank" rel="noreferrer" className="text-navy-700 hover:underline">
                {pickup}
              </a>
            ) : (
              pickup
            )
          }
        />
        <Fact
          label="التسليم"
          value={
            deliveryUrl ? (
              <a
                href={deliveryUrl}
                target="_blank"
                rel="noreferrer"
                className="text-navy-700 hover:underline"
              >
                {delivery}
              </a>
            ) : (
              delivery
            )
          }
          hint={
            [trip.delivery?.receiver_name, trip.delivery?.receiver_phone]
              .filter(Boolean)
              .join(' · ') || undefined
          }
        />
        {order ? (
          <Fact
            label="أمر النقل"
            value={
              <Link
                to={`/transport/orders/${order.id}`}
                className="font-mono text-navy-700 hover:underline"
                dir="ltr"
              >
                {order.order_number}
              </Link>
            }
          />
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-slate-100 bg-slate-50 px-4 py-3 sm:grid-cols-3">
        <Fact
          label="المغادرة المتوقعة"
          value={formatTransportDateTime(
            expectedDepartureAt === undefined ? trip.expected_departure_at : expectedDepartureAt
          )}
          hint="من قائمة عمل النقل"
        />
        <Fact
          label={portPickup ? 'الخروج الفعلي من الميناء' : 'الخروج الفعلي من موقع الاستلام'}
          value={formatTransportDateTime(trip.port_exited_at)}
          hint="من تنفيذ الرحلة"
        />
        <Fact
          label="فرق المغادرة"
          value={
            delay ? <span className={delayClass}>{delay.text}</span> : '—'
          }
        />
      </div>
    </section>
  )
}
