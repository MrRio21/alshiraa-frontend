import type { YardSlotStatus } from './yardSlot.type'

/** Same limits as the backend (YardZone::MAX_LEVELS / MAX_SLOTS). */
export const MAX_ZONE_LEVELS = 4

export interface YardZone {
  id: number
  yard_id: number
  code: string
  name_ar: string
  name_en: string | null
  slots_count: number
  max_levels: number
  sort_order: number
  is_active: boolean
  notes: string | null
}

export interface YardZoneInput {
  code: string
  name_ar: string
  name_en?: string | null
  slots_count: number
  max_levels: number
  is_active?: boolean
  notes?: string | null
}

export type YardCargoType = 'container' | 'parcels' | 'tank'

export const CARGO_TYPE_LABELS: Record<YardCargoType, string> = {
  container: 'حاوية',
  parcels: 'طرود',
  tank: 'تانك',
}

export type YardContainerLoad = 'full' | 'empty'

export const CONTAINER_LOAD_LABELS: Record<YardContainerLoad, string> = {
  full: 'ممتلئة',
  empty: 'فارغة',
}

export interface YardMapEntry {
  id: number
  entry_number: string
  cargo_type: YardCargoType | null
  container_number: string | null
  client_id: number | null
  client_name_ar: string | null
  client_name_en: string | null
  entered_at: string
  expected_exit_at: string | null
  is_overdue: boolean
  /** Its exit is recorded and it has not left yet. */
  exit_state?: 'awaiting_invoice' | 'awaiting_payment' | 'ready' | null
  is_hazardous: boolean
  is_refrigerated: boolean
}

export interface YardMapLevel {
  /** 1 is the ground. */
  level: number
  label: string
  status: YardSlotStatus
  /** Null when empty, or when it belongs to another client. */
  entry: YardMapEntry | null
}

export interface YardMapSlot {
  id: number
  slot_code: string
  position: number | null
  status: YardSlotStatus
  max_levels: number
  levels: YardMapLevel[]
}

export interface YardMapSummary {
  total: number
  occupied: number
  available: number
}

export interface YardMapSection {
  summary: YardMapSummary
  slots: YardMapSlot[]
}

export interface YardMapZone extends YardMapSection {
  id: number
  code: string
  name_ar: string
  name_en: string | null
  slots_count: number
  max_levels: number
}

export interface YardMap {
  yard_id: number
  summary: YardMapSummary
  zones: YardMapZone[]
  /** Slots added by hand, outside any zone. */
  unzoned: YardMapSection
}

export interface MoveYardEntryInput {
  yard_slot_id: number
  slot_level?: number
  reason?: string
}
