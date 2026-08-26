export interface ShipmentActivityActor {
  id: number
  name: string
}

export interface ShipmentActivityLog {
  id: number
  shipment_id: number
  event_type: string
  field: string | null
  old_value: unknown
  new_value: unknown
  actor_id: number | null
  actor?: ShipmentActivityActor | null
  metadata?: {
    actor_type?: string
    changes?: Record<string, { old?: unknown; new?: unknown }>
    charge_id?: number
    charge_type?: string
    invoice_attached?: boolean
    original_filename?: string
    storage_start_date?: string | null
    [key: string]: unknown
  } | null
  created_at: string
}
