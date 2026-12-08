export type PlaceType = 'city' | 'port' | 'yard'

/** A route end as the API returns it (city, port or yard). */
export interface PlaceSummary {
  id: number
  type: PlaceType
  name_ar: string
  name_en: string | null
}

/** A row of GET /places/options. `source_id` is the city / port / yard id. */
export interface PlaceOption {
  id: number
  type: PlaceType
  source_id: number | null
  /** City the place is in (itself for a city). */
  city_id: number | null
  name: string
}

/** Form value of a route end: the type chosen first, then the place id (0 = not chosen). */
export interface PlaceValue {
  type: PlaceType
  id: number
}

export const PLACE_TYPE_LABELS: Record<PlaceType, string> = {
  city: 'مدينة',
  port: 'ميناء',
  yard: 'ساحة',
}

export function placeLabel(place: PlaceSummary | null | undefined): string {
  if (!place) return '—'
  return place.type === 'city' ? place.name_ar : `${PLACE_TYPE_LABELS[place.type]} ${place.name_ar}`
}
