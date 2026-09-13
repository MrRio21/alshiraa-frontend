import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { TransportResourceAvailability } from '../../types/transportAvailability.type'
import { otherActiveTrips } from '../../utils/transportTrip.helpers'
import { t } from '@/i18n/t'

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
  const busyWithoutTrips =
    others.length === 0 && availability?.status === 'busy' && excludeTripId == null
  if (others.length === 0 && !busyWithoutTrips) return null

  const isDriver = kind === 'driver'
  const headline = isDriver ? t('السائق لديه رحلة نشطة أخرى') : t('المركبة مرتبطة برحلة نشطة أخرى')

  return (
    <div
      role="status"
      className={
        isDriver
          ? 'rounded-lg border-2 border-amber-400 bg-amber-100 px-3 py-2.5 text-amber-950 shadow-sm'
          : 'rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900'
      }
    >
      <p className={`flex items-start gap-2 ${isDriver ? 'text-sm font-bold' : 'text-sm font-semibold'}`}>
        <AlertTriangle
          className={`mt-0.5 shrink-0 ${isDriver ? 'h-5 w-5 text-amber-600' : 'h-4 w-4 text-amber-600'}`}
        />
        <span>{headline}</span>
      </p>
      {others.length > 0 && (
        <ul className="mt-2 space-y-1.5 pe-7">
          {others.map((trip) => (
            <li key={trip.trip_id} className="text-sm">
              <span className="text-amber-800">{t('رحلة')} </span>
              <Link
                to={`/transport/trips/${trip.trip_id}`}
                className="font-mono font-semibold text-amber-950 underline decoration-amber-400 underline-offset-2 hover:text-navy-800"
                dir="ltr"
              >
                {trip.trip_number}
              </Link>
              {trip.shipment_transaction_number && (
                <>
                  <span className="mx-1.5 text-amber-700">·</span>
                  <span className="text-amber-800">{t('المعاملة')} </span>
                  <span dir="ltr" className="font-mono font-semibold text-amber-950">
                    {trip.shipment_transaction_number}
                  </span>
                </>
              )}
              {trip.trip_status_label && (
                <span className="me-1.5 text-amber-800"> · {trip.trip_status_label}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs font-medium text-amber-800">{t('تحذير فقط — لا يمنع إنشاء الرحلة.')}</p>
    </div>
  )
}
