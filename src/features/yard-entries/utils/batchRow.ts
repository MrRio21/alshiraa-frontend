import type { BatchEntryItemInput } from '../types/yardEntryBatch.type'
import { EMPTY_TERMS, type StorageTerms } from './storageTerms'

/** As typed; what is left empty comes from the shared data. */
export interface RowDetails {
  item_description: string
  weight_kg: string
  volume_cbm: string
  packages_count: string
  seal_number: string
  condition_status: string
  inspection_notes: string
}

export interface DraftRow extends RowDetails {
  key: string
  yard_slot_id: number | null
  container_number: string
  free_days: string
  /** Only what differs from the shared agreement. */
  terms: StorageTerms
  /** Its details are open under it. */
  open: boolean
}

let rowKeySeq = 0
export const nextRowKey = () => `row-${++rowKeySeq}-${Date.now()}`

export function emptyRow(yard_slot_id: number | null = null): DraftRow {
  return {
    key: nextRowKey(),
    yard_slot_id,
    container_number: '',
    free_days: '',
    terms: EMPTY_TERMS,
    open: false,
    item_description: '',
    weight_kg: '',
    volume_cbm: '',
    packages_count: '',
    seal_number: '',
    condition_status: '',
    inspection_notes: '',
  }
}

/** Something is filled in under the row (item_description has its own column for parcels). */
export function hasDetails(row: DraftRow, isParcels: boolean): boolean {
  const own = [row.weight_kg, row.condition_status, row.inspection_notes]
  return [...own, ...(isParcels ? [row.volume_cbm, row.packages_count, row.seal_number] : [row.item_description])].some(Boolean)
}

/** Only what the row sets itself: an empty field must not hide the shared one. */
export function rowPayload(row: DraftRow, isParcels: boolean): Partial<BatchEntryItemInput> {
  const text = (value: string) => value.trim() || undefined
  const number = (value: string) => (value === '' ? undefined : Number(value))
  const fields: Partial<BatchEntryItemInput> = {
    container_number: isParcels ? undefined : text(row.container_number),
    item_description: text(row.item_description),
    weight_kg: number(row.weight_kg),
    volume_cbm: isParcels ? number(row.volume_cbm) : undefined,
    packages_count: isParcels ? number(row.packages_count) : undefined,
    seal_number: isParcels ? text(row.seal_number) : undefined,
    condition_status: number(row.condition_status),
    inspection_notes: text(row.inspection_notes),
  }
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
}
