import { formatQty } from '@/features/shipments/utils/shipmentLabels'
import type {
  TransportWorkQueueItem,
  TransportWorkQueueParty,
} from '../types/transportWorkQueue.type'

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
    return `${count.toLocaleString('ar-SA')} حاوية`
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
