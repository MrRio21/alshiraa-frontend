import { getEntrySlot, type YardEntry } from '../types/yardEntry.type'

export interface EntryBatchGroup {
  key: string
  batchReference: string | null
  /** batch_reference when available, otherwise the single entry's own reference number. */
  reference: string
  entries: YardEntry[]
  clientName: string
  clientId: number
  containerNumber: string | null
  driverName: string | null
  driverPhone: string | null
  vehiclePlate: string | null
  goodsDescription: string | null
  isHazardous: boolean
  latestDate: string
  hasActive: boolean
  allExited: boolean
}

/** Groups a flat list of yard entries into shipments by `batch_reference`. */
export function groupEntriesByBatch(entries: YardEntry[]): EntryBatchGroup[] {
  const map = new Map<string, YardEntry[]>()
  for (const entry of entries) {
    const key = entry.batch_reference || `single-${entry.id}`
    const list = map.get(key)
    if (list) {
      list.push(entry)
    } else {
      map.set(key, [entry])
    }
  }

  const groups: EntryBatchGroup[] = []
  for (const [key, list] of map) {
    const sorted = [...list].sort((a, b) => a.id - b.id)
    const first = sorted[0]
    const containerNumber = sorted.find((e) => e.container?.container_number)?.container
      ?.container_number

    groups.push({
      key,
      batchReference: first.batch_reference,
      reference: first.batch_reference || first.entry_reference_number,
      entries: sorted,
      clientName: first.client?.name_ar || first.client?.name || `#${first.client_id}`,
      clientId: first.client_id,
      containerNumber: containerNumber ?? null,
      driverName: first.driver_name,
      driverPhone: first.driver_phone,
      vehiclePlate: first.vehicle_plate,
      goodsDescription: first.goods_description,
      isHazardous: sorted.some((e) => e.is_hazardous),
      latestDate: sorted.reduce(
        (max, e) => (e.entry_date > max ? e.entry_date : max),
        first.entry_date
      ),
      hasActive: sorted.some((e) => e.status === 0),
      allExited: sorted.every((e) => e.status === 1),
    })
  }

  groups.sort((a, b) => (a.latestDate < b.latestDate ? 1 : -1))
  return groups
}

/** Approximate number of billable days between entry_date and now (min 1). */
export function estimateDaysSince(dateStr: string): number {
  const diff = Date.now() - new Date(dateStr).getTime()
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

export function entrySlotLabel(entry: YardEntry): string {
  return getEntrySlot(entry)?.slot_number ?? `#${entry.yard_slot_id}`
}
