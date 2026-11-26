import type {
  TransportOrderCitySummary,
  TransportOrderPlanningLocation,
} from '../types/transportOrder.type'
import { formatPlanningLocationName, formatTransportCityName } from './transportOrder.helpers'

/** Backend TransportLocationType::Port = 0; port locations are coded PORT-<port code>. */
export function isPortLocation(location?: TransportOrderPlanningLocation | null): boolean {
  if (!location) return false
  const type = location.location_type
  if (type === 0 || type === '0' || type === 'port') return true
  return Boolean(location.location_code?.toUpperCase().startsWith('PORT-'))
}

export interface PlanningPlace {
  /** What to show first: the saved location (a port, a yard, a site) or the city. */
  primary: string | null
  /** The city, when the primary line is a location. */
  secondary: string | null
  isPort: boolean
  mapUrl: string | null
}

/** Describes a pickup / delivery point place-first: "ميناء الدمام · الدمام" rather than the city alone. */
export function planningPlace(
  point?: {
    city?: TransportOrderCitySummary | null
    location?: TransportOrderPlanningLocation | null
    location_url?: string | null
  } | null
): PlanningPlace {
  const city = formatTransportCityName(point?.city) || null
  const location = formatPlanningLocationName(point?.location) || null
  const mapUrl = point?.location_url?.trim() || null
  if (location) {
    return {
      primary: location,
      secondary: city && city !== location ? city : null,
      isPort: isPortLocation(point?.location),
      mapUrl,
    }
  }
  return { primary: city, secondary: null, isPort: false, mapUrl }
}

/** One-line label for summaries: "ميناء الدمام — الدمام", or the city alone. */
export function planningPlaceLabel(point?: Parameters<typeof planningPlace>[0]): string {
  const place = planningPlace(point)
  return [place.primary, place.secondary].filter(Boolean).join(' — ') || '—'
}
