/** A place on the trip (pickup or delivery). */
export interface DriverTripPlace {
  city: { id: number; name_ar: string; name_en: string | null } | null
  location: { id: number; name: string; address?: string | null; instructions?: string | null } | null
  location_url: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
}

export interface DriverTripStep {
  id: number
  name: string
  description: string | null
  trip_status: string | null
  done: boolean
  current: boolean
  /** Only the office applies this step (closing the trip). */
  office_only: boolean
  done_at: string | null
  notes: string | null
}

/** DriverTripResource */
export interface DriverTrip {
  id: number
  trip_number: string
  status: string
  status_label: string
  is_closed: boolean
  leg_type_label: string
  destination_type: string
  order: {
    order_number: string
    client_name: string | null
    transaction_number: string | null
    bl_number: string | null
  } | null
  pickup: DriverTripPlace | null
  delivery: DriverTripPlace | null
  yard_name: string | null
  vehicle_plate: string | null
  trailer_plate: string | null
  containers?: {
    id: number
    container_number: string
    container_size: string | null
    container_type: string | null
    seal_number: string | null
    fasah_appointment_at: string | null
  }[]
  /** Detail only: files the driver may open. */
  attachments?: DriverTripAttachment[]
  planned_start_at: string | null
  planned_pickup_at: string | null
  planned_delivery_at: string | null
  completed_at: string | null
  current_step: { id: number; name: string; office_only: boolean } | null
  steps_done: number
  steps_total: number
  steps?: DriverTripStep[]
}

export type DriverTripScope = 'active' | 'history'

/** client_pod / fasah_appointment / customs_declaration come with the shipment; our_pod is sent by the officer. */
export type DriverAttachmentCategory = 'client_pod' | 'fasah_appointment' | 'customs_declaration' | 'our_pod'

export interface DriverTripAttachment {
  kind: 'document' | 'pod'
  id: number
  category: DriverAttachmentCategory | string | null
  label: string | null
  file_name: string | null
  container_number: string | null
  sent_at?: string | null
  /** API path (under /api/v1) to fetch the file with the driver's token. */
  download_path: string
}
