import type { YardEntryType } from './yardEntry.type'

export interface BatchEntryItemInput {
  entry_number: string
  yard_slot_id?: number | null
  entry_type?: YardEntryType
  entered_at?: string
  expected_exit_at?: string | null
  shipment_id?: number | null
  shipment_container_id?: number | null
  item_description?: string | null
  free_days?: number
  condition_on_entry?: string | null
  notes?: string | null
}

export interface CreateYardEntryBatchInput {
  yard_id: number
  client_id?: number | null
  shipment_id?: number | null
  shipment_container_id?: number | null
  transport_order_id?: number | null
  entry_type?: YardEntryType
  entered_at?: string
  external_reference?: string | null
  external_customer_name?: string | null
  item_description?: string | null
  free_days?: number
  entries: BatchEntryItemInput[]
}

export type CreateYardEntryBatchResponse = import('./yardEntry.type').YardEntry[]

/**
 * Laravel returns 422 field errors keyed like `entries.0.entry_number`.
 * This parses those into a per-row-index map for inline table rendering.
 */
export function parseBatchRowErrors(
  fieldErrors: Record<string, string[]> | null
): Record<number, Record<string, string>> {
  const rowErrors: Record<number, Record<string, string>> = {}
  if (!fieldErrors) return rowErrors

  for (const [key, messages] of Object.entries(fieldErrors)) {
    const match = /^entries\.(\d+)\.(.+)$/.exec(key)
    if (!match) continue
    const index = Number(match[1])
    const field = match[2]
    rowErrors[index] ??= {}
    rowErrors[index][field] = messages[0]
  }

  return rowErrors
}

/** Non row-specific errors (e.g. yard_id, client_id) for a general summary. */
export function parseBatchTopLevelErrors(
  fieldErrors: Record<string, string[]> | null
): string[] {
  if (!fieldErrors) return []
  return Object.entries(fieldErrors)
    .filter(([key]) => !/^entries\./.test(key))
    .flatMap(([, messages]) => messages)
}
