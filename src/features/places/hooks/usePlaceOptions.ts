import { useQuery } from '@tanstack/react-query'
import { fetchPlaceOptions } from '../api/placeService'
import type { PlaceOption, PlaceType } from '../types/place.type'

export const placeKeys = {
  options: (type?: PlaceType) => ['places', 'options', type ?? 'all'] as const,
}

/** Master data: cached for the session, one request per type filter. */
export function usePlaceOptions(type?: PlaceType) {
  return useQuery({
    queryKey: placeKeys.options(type),
    queryFn: () => fetchPlaceOptions(type),
    staleTime: 5 * 60 * 1000,
  })
}

/** The place standing for a port (e.g. the shipment port of entry). */
export function placeOfPort(places: PlaceOption[] | undefined, portId: number | null | undefined): number | null {
  if (!places || !portId) return null
  return places.find((place) => place.type === 'port' && place.source_id === portId)?.id ?? null
}

/** City of a place (itself for a city), from the cached options. */
export function cityOfPlace(places: PlaceOption[] | undefined, placeId: number | null | undefined): number | null {
  if (!places || !placeId) return null
  return places.find((place) => place.id === placeId)?.city_id ?? null
}
