import type { YardEntry, YardEntryCondition, YardEntryType } from './yardEntry.type'

export interface BatchEntryItemInput {
  entry_reference_number: string
  yard_slot_id: number
  entry_type: YardEntryType
  packages_count?: number | null
  condition_status?: YardEntryCondition
  price?: number | null
}

export interface CreateYardEntryBatchInput {
  batch_reference: string
  client_id: number
  container_id?: number | null
  driver_name?: string | null
  driver_phone?: string | null
  vehicle_plate?: string | null
  is_hazardous?: boolean
  is_refrigerated?: boolean
  goods_description?: string | null
  entries: BatchEntryItemInput[]
}

export type CreateYardEntryBatchResponse = YardEntry[]

/**
 * Laravel returns 422 field errors keyed like `entries.0.entry_reference_number`.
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

/** Non row-specific errors (e.g. batch_reference, client_id) for a general summary. */
export function parseBatchTopLevelErrors(
  fieldErrors: Record<string, string[]> | null
): string[] {
  if (!fieldErrors) return []
  return Object.entries(fieldErrors)
    .filter(([key]) => !/^entries\./.test(key))
    .flatMap(([, messages]) => messages)
}
