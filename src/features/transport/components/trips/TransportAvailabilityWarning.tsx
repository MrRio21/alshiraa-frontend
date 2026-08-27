import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { TransportResourceAvailability } from '../../types/transportAvailability.type'
import { otherActiveTrips } from '../../utils/transportTrip.helpers'

interface TransportAvailabilityWarningProps {
  kind: 'driver' | 'vehicle'
  availability?: TransportResourceAvailability | null
  excludeTripId?: number
}

export function TransportAvailabilityWarning({
  kind,
  availability,
  excludeTripId,
}: TransportAvailabilityWarningProps) {
  const others = otherActiveTrips(availability, excludeTripId)
  if (others.length === 0) return null

  const headline =
    kind === 'driver' ? 'السائق لديه رحلة نشطة أخرى' : 'المركبة مرتبطة برحلة نشطة أخرى'

  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <p className="flex items-start gap-2 font-medium">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{headline}</span>
      </p>
      <ul className="mt-1.5 space-y-1 pr-6 text-xs text-amber-800">
        {others.map((trip) => (
          <li key={trip.trip_id}>
            <Link
              to={`/transport/trips/${trip.trip_id}`}
              className="font-mono hover:underline"
              dir="ltr"
            >
              {trip.trip_number}
            </Link>
            {trip.shipment_transaction_number && (
              <span className="mr-2">
                · المعاملة{' '}
                <span dir="ltr" className="font-mono">
                  {trip.shipment_transaction_number}
                </span>
              </span>
            )}
            {trip.trip_status_label && <span> · {trip.trip_status_label}</span>}
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-xs text-amber-700">يمكن المتابعة — التحذير للتنبيه فقط.</p>
    </div>
  )
}
