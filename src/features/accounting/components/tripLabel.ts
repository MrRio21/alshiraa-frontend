import { localizedName } from '@/i18n/locale'
import type { TripSummary } from '../types/shipmentService.type'

/** "TRP-… — plate · driver / carrier" for pickers and table cells. */
export function tripLabel(trip: TripSummary): string {
  const who = [trip.vehicle?.plate_number, trip.driver ? localizedName(trip.driver) : null, trip.carrier ? localizedName(trip.carrier) : null]
    .filter(Boolean)
    .join(' · ')

  return who ? `${trip.trip_number} — ${who}` : trip.trip_number
}
