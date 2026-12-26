import { getEntrySlot, type YardEntry } from '../types/yardEntry.type'

export interface EntryBatchGroup {
  key: string
  externalReference: string | null
  /** external_reference when available, otherwise the single entry's own entry_number. */
  reference: string
  entries: YardEntry[]
  clientName: string
  clientId: number
  containerNumber: string | null
  goodsDescription: string | null
  latestDate: string
  hasActive: boolean
  allExited: boolean
}

/** Groups a flat list of yard entries into shipments by `external_reference`. */
export function groupEntriesByBatch(entries: YardEntry[]): EntryBatchGroup[] {
  const map = new Map<string, YardEntry[]>()
  for (const entry of entries) {
    const key = entry.external_reference || `single-${entry.id}`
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
    const containerNumber =
      sorted.map((e) => e.container_number || e.shipment_container?.container_number).find(Boolean) ?? null

    groups.push({
      key,
      externalReference: first.external_reference,
      reference: first.external_reference || first.entry_number,
      entries: sorted,
      clientName: first.client?.name_ar || first.client?.name || first.external_customer_name || '—',
      clientId: first.client_id ?? 0,
      containerNumber,
      goodsDescription: first.item_description,
      latestDate: sorted.reduce(
        (max, e) => (e.entered_at > max ? e.entered_at : max),
        first.entered_at
      ),
      hasActive: sorted.some((e) => e.status === 'active'),
      allExited: sorted.every((e) => e.status === 'exited'),
    })
  }

  groups.sort((a, b) => (a.latestDate < b.latestDate ? 1 : -1))
  return groups
}

/** Approximate number of billable days between entered_at and now (min 1). */
export function estimateDaysSince(dateStr: string): number {
  const diff = Date.now() - new Date(dateStr).getTime()
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

export function entrySlotLabel(entry: YardEntry): string {
  return entry.place_label ?? getEntrySlot(entry)?.slot_code ?? '—'
}
