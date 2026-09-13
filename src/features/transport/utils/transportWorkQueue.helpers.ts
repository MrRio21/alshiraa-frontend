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

  const scored = locations.flatMap((location) => {
    const name = normalizePlaceName(
      location.name_ar?.trim() || location.name?.trim() || location.name_en?.trim() || ''
    )
    if (!name) return []
    const score =
      name === needle ? 3 : name.includes(needle) || needle.includes(name) ? 2 : 0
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
