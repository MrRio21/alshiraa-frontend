/** A container type the user keeps (`/yard-container-types`), chosen at check-in. */
export interface YardContainerType {
  id: number
  name_ar: string
  name_en: string | null
  /** Localized display name. */
  name: string
  description: string | null
  is_active: boolean
  entries_count?: number
  created_at: string
  updated_at: string
}

export interface CreateYardContainerTypeInput {
  name_ar: string
  name_en?: string | null
  description?: string | null
  is_active?: boolean
}
