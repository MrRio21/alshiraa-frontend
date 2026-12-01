/** A role a trip step can be shown to (TransportTripStepRoles::option). */
export interface TripStepRole {
  id: number
  name: string
  label: string
}

/** TransportTripStepResource */
export interface TransportTripStep {
  id: number
  name_ar: string
  name_en: string | null
  name: string
  description: string | null
  /** Built-in trip status this step stands for (cannot be deleted). */
  trip_status: string | null
  trip_status_label: string | null
  is_system: boolean
  sort_order: number
  is_active: boolean
  roles: TripStepRole[]
  created_at: string
  updated_at: string
}

export interface TransportTripStepInput {
  name_ar: string
  name_en?: string | null
  description?: string | null
  role_ids: number[]
}

export interface TransportTripStepListParams {
  is_active?: 0 | 1
  visible_to_me?: 1
}
