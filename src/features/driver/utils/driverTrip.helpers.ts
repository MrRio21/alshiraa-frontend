import type { DriverTrip, DriverTripPlace } from '../types/driverTrip.type'

/** Location name, else city, else null. */
export function placeName(place: DriverTripPlace | null | undefined, locale = 'ar'): string | null {
  if (!place) return null
  if (place.location?.name) return place.location.name
  if (place.city) return locale === 'ar' ? place.city.name_ar : place.city.name_en ?? place.city.name_ar
  return null
}

/** Where the trip ends: the yard on a yard leg, else the delivery place. */
export function destinationName(trip: DriverTrip, locale = 'ar'): string | null {
  if (trip.destination_type !== 'customer' && trip.yard_name) return trip.yard_name
  return placeName(trip.delivery, locale)
}

/** 0–100, for the progress bar. */
export function progressPercent(trip: Pick<DriverTrip, 'steps_done' | 'steps_total'>): number {
  if (trip.steps_total <= 0) return 0
  return Math.round((trip.steps_done / trip.steps_total) * 100)
}

/** A maps link the phone can open: the saved URL, else a search for the address. */
export function mapsUrl(place: DriverTripPlace | null | undefined): string | null {
  if (!place) return null
  if (place.location_url) return place.location_url
  const query = [place.location?.address, place.location?.name, place.city?.name_ar]
    .filter(Boolean)
    .join('، ')
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : null
}
