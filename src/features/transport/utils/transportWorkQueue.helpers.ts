import { formatQty } from '@/features/shipments/utils/shipmentLabels'
import type { TransportLocation } from '../types/transportLocation.type'
import type {
  TransportWorkQueueItem,
  TransportWorkQueueParty,
} from '../types/transportWorkQueue.type'
import { getDateLocale } from '@/i18n/locale'

export function normalizePlaceName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
}

const PLACE_KIND_PREFIXES = [
  /^(ميناء|مطار|منفذ|محطة|مرسى)\s+/,
  /^(the\s+)?islamic\s+/,
  /^(the\s+)?(sea\s*)?port\s+(of\s+)?/,
  /^(the\s+)?airport\s+(of\s+)?/,
  /^(the\s+)?seaport\s+(of\s+)?/,
]

const PLACE_KIND_SUFFIXES = [
  /\s+islamic(\s+port)?$/,
  /\s+(sea\s*)?port$/,
  /\s+seaport$/,
  /\s+international(\s+airport)?$/,
  /\s+airport$/,
]

/** Strips port/airport wording so "ميناء جدة" and "Jeddah Islamic Port" resolve to the city name. */
export function stripPlaceKindTokens(value: string): string {
  let text = normalizePlaceName(value)
  if (!text) return ''
  for (const prefix of PLACE_KIND_PREFIXES) {
    text = text.replace(prefix, '')
  }
  for (const suffix of PLACE_KIND_SUFFIXES) {
    text = text.replace(suffix, '')
  }
  return text.trim()
}

export function locationSearchFromPortName(portName: string | null | undefined): string | null {
  if (!portName?.trim()) return null
  const stripped = portName
    .trim()
    .replace(/^(ميناء|مطار|منفذ|محطة|مرسى)\s+/i, '')
    .replace(/^(the\s+)?islamic\s+/i, '')
    .replace(/^(the\s+)?(sea\s*)?port\s+(of\s+)?/i, '')
    .replace(/^(the\s+)?airport\s+(of\s+)?/i, '')
    .replace(/^(the\s+)?seaport\s+(of\s+)?/i, '')
    .replace(/\s+islamic(\s+port)?$/i, '')
    .replace(/\s+(sea\s*)?port$/i, '')
    .replace(/\s+seaport$/i, '')
    .replace(/\s+international(\s+airport)?$/i, '')
    .replace(/\s+airport$/i, '')
    .trim()
  return stripped || portName.trim()
}

export function matchCityByName<
  T extends { id: number; name?: string | null; name_ar?: string | null; name_en?: string | null },
>(cities: T[], cityName?: string | null): T | null {
  const needle = cityName ? normalizePlaceName(cityName) : ''
  if (!needle) return null
  return (
    cities.find((city) => {
      const names = [city.name_ar, city.name, city.name_en]
      return names.some((name) => name && normalizePlaceName(name) === needle)
    }) ?? null
  )
}

type NamedCity = { id: number; name?: string | null; name_ar?: string | null; name_en?: string | null }

function cityNameCandidates(city: NamedCity): string[] {
  return [city.name_ar, city.name, city.name_en].filter((name): name is string => Boolean(name?.trim()))
}

/** Matches a city from a port/location label: exact, stripped ("ميناء جدة" → جدة), or longest contained name. */
export function matchCityFromPlaceName<T extends NamedCity>(
  cities: T[],
  placeName?: string | null
): T | null {
  if (!placeName?.trim() || cities.length === 0) return null

  const exact = matchCityByName(cities, placeName)
  if (exact) return exact

  const stripped = stripPlaceKindTokens(placeName)
  if (stripped) {
    const strippedExact = matchCityByName(cities, stripped)
    if (strippedExact) return strippedExact
  }

  const needles = [normalizePlaceName(placeName), stripped].filter(
    (needle, index, list) => needle.length >= 3 && list.indexOf(needle) === index
  )
  if (needles.length === 0) return null

  let best: T | null = null
  let bestLen = 0
  for (const city of cities) {
    for (const name of cityNameCandidates(city)) {
      const normalized = normalizePlaceName(name)
      if (normalized.length < 3) continue
      const hit = needles.some(
        (needle) => needle === normalized || needle.includes(normalized) || normalized.includes(needle)
      )
      if (hit && normalized.length > bestLen) {
        best = city
        bestLen = normalized.length
      }
    }
  }
  return best
}

export function matchCityFromPlaceNames<T extends NamedCity>(
  cities: T[],
  ...placeNames: Array<string | null | undefined>
): T | null {
  for (const placeName of placeNames) {
    const matched = matchCityFromPlaceName(cities, placeName)
    if (matched) return matched
  }
  return null
}

export function workQueuePortName(port?: {
  name_ar?: string | null
  name_en?: string | null
  name?: string | null
} | null): string | null {
  if (!port) return null
  return port.name_ar?.trim() || port.name?.trim() || port.name_en?.trim() || null
}

export function matchTransportLocationToPort(
  locations: TransportLocation[],
  portName: string | null | undefined
): TransportLocation | null {
  const needle = portName ? normalizePlaceName(portName) : ''
  if (!needle) return null
  const strippedNeedle = stripPlaceKindTokens(portName ?? '')

  const scored = locations.flatMap((location) => {
    const name = normalizePlaceName(
      location.name_ar?.trim() || location.name?.trim() || location.name_en?.trim() || ''
    )
    if (!name) return []
    const strippedName = stripPlaceKindTokens(name)
    const exact =
      name === needle || (Boolean(strippedNeedle) && strippedName === strippedNeedle)
    const partial =
      name.includes(needle) ||
      needle.includes(name) ||
      (strippedNeedle.length >= 3 &&
        (strippedName.includes(strippedNeedle) || strippedNeedle.includes(strippedName)))
    const score = exact ? 3 : partial ? 2 : 0
    if (!score) return []
    const isPort = Number(location.location_type) === 0
    return [{ location, score: score + (isPort ? 1 : 0) }]
  })

  if (scored.length === 0) return null
  scored.sort((a, b) => b.score - a.score)
  return scored[0]?.location ?? null
}

export function workQueuePartyName(party?: TransportWorkQueueParty | null): string {
  if (!party) return '—'
  return party.name_ar?.trim() || party.name_en?.trim() || party.code?.trim() || '—'
}

export function workQueueUserName(user?: { name?: string | null } | null): string {
  return user?.name?.trim() || '—'
}

export function formatCargoQuantity(item: TransportWorkQueueItem): string | null {
  const { cargo } = item
  if (cargo.is_container_cargo) {
    const count = cargo.containers_count
    if (!count) return null
    return `${count.toLocaleString(getDateLocale())} حاوية`
  }

  const parts: string[] = []
  if (cargo.packages_count != null && cargo.packages_count !== 0) {
    parts.push(`${formatQty(cargo.packages_count)} طرد`)
  }
  if (cargo.gross_weight != null && cargo.gross_weight !== '') {
    parts.push(`${formatQty(cargo.gross_weight)} كجم`)
  }
  return parts.length > 0 ? parts.join(' · ') : null
}

export function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function datetimeLocalToIso(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toISOString()
}

/** Compact Arabic display for expected departure, e.g. `اليوم 4:30 م`. */
export function formatExpectedDepartureDisplay(iso: string | null | undefined): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso

  const time = date.toLocaleTimeString(getDateLocale(), { hour: 'numeric', minute: '2-digit' })
  const today = new Date()
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const dayDiff = Math.round((startOfDate - startOfToday) / 86_400_000)

  if (dayDiff === 0) return `اليوم ${time}`
  if (dayDiff === 1) return `غداً ${time}`
  if (dayDiff === -1) return `أمس ${time}`

  const datePart = date.toLocaleDateString(getDateLocale(), {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' as const } : {}),
  })
  return `${datePart} ${time}`
}
