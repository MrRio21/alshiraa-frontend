import type { PaginationParams } from '@/types/api.type'

/** A person who is not a registered client; always pays cash. */
export interface YardWalkIn {
  id_number: string
  name: string
  phone: string
  /** Entries registered, and how many of them are still in the yard. */
  entries: number
  inside: number
  last_entered_at: string
}

export interface YardWalkInListParams extends PaginationParams {
  search?: string
  yard_id?: number
}

/** Whose ID number it is. */
export interface YardWalkInLookup {
  client: { id: number; name_ar: string; name_en: string | null } | null
  person: { name: string; phone: string; entries: number } | null
}
