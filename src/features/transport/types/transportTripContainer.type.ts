export interface TransportTripContainerShipmentSummary {
  id: number
  shipment_id?: number
  container_number?: string | null
  container_size?: string | null
  container_type?: string | null
  seal_number?: string | null
  gross_weight?: number | string | null
  current_status?: string | null
}

export interface TransportTripContainerUserSummary {
  id: number
  name: string
}

/** Pivot row from GET/POST /transport-trips/{id}/containers */
export interface TransportTripContainer {
  id: number
  transport_trip_id: number
  shipment_container_id: number
  container?: TransportTripContainerShipmentSummary | null
  attached_by?: number | null
  attached_by_user?: TransportTripContainerUserSummary | null
  created_at?: string | null
}

export interface AttachTransportTripContainersPayload {
  shipment_container_id?: number
  container_ids?: number[]
}

export interface TransportTripEmbeddedContainer {
  id: number
  container_number?: string | null
  container_type?: string | null
  container_size?: string | null
  seal_number?: string | null
  attached_at?: string | null
  attached_by?: number | null
}

export interface TransportContainerProgressTrip {
  trip_id: number
  trip_number: string
  trip_status?: string | null
  driver?: {
    id: number
    driver_code?: string | null
    name?: string | null
    phone?: string | null
  } | null
  vehicle?: {
    id: number
    vehicle_code?: string | null
    plate_number?: string | null
  } | null
  actual_start_at?: string | null
  port_exited_at?: string | null
  delivered_at?: string | null
  pod_status?: string | null
  /** customer | company_yard | external_yard | empty_return */
  destination_type?: string | null
  /** delivery | empty (after the customer delivery) */
  leg_type?: string | null
  /** "City — Location" of this trip's pickup (order fallback). */
  pickup_label?: string | null
  /** Delivery point, or the yard name when the trip goes to a yard. */
  delivery_label?: string | null
}

export type TransportContainerProgressStatus =
  | 'unplanned'
  | 'planned'
  | 'assigned'
  | 'moving'
  | 'at_yard'
  | 'delivered'
  | 'completed'

export interface TransportContainerProgressRow {
  shipment_container_id: number
  container_number?: string | null
  container_size?: string | null
  container_type?: string | null
  status: TransportContainerProgressStatus | string
  status_label?: string
  trip?: TransportContainerProgressTrip | null
  /** Every non-cancelled movement of this container, oldest first. */
  movements?: TransportContainerProgressTrip[]
  /** The empty's way back after the customer delivery. */
  empty_return?: TransportEmptyReturnState | null
}

export type TransportEmptyReturnStateCode =
  | 'not_due'
  | 'pending'
  | 'returning'
  | 'at_yard'
  | 'awaiting_proof'
  | 'returned'

export interface TransportEmptyReturnTripSummary {
  id: number
  trip_number: string
  status?: string | null
  status_label?: string | null
  destination_type?: string | null
  destination_label?: string | null
  /** To a yard: why the empty was not handed back straight away. */
  yard_reason?: string | null
  driver?: { id: number; name?: string | null } | null
  vehicle?: { id: number; plate_number?: string | null } | null
}

export interface TransportEmptyReturnConfirmation {
  id: number
  returned_on?: string | null
  transport_trip_id?: number | null
  /** Confirmed without a trip of ours. */
  direct: boolean
  confirmed_by?: { id: number; name?: string | null } | null
  notes?: string | null
  /** Direct returns: who moved the empty and where — for the record, nothing billed. */
  movement?: TransportEmptyReturnMovement | null
  has_proof: boolean
  proof_name?: string | null
  proof_uploaded_at?: string | null
}

export interface TransportEmptyReturnMovement {
  from_place?: { id: number; name_ar?: string | null; name_en?: string | null } | null
  to_place?: { id: number; name_ar?: string | null; name_en?: string | null } | null
  vehicle?: { id: number; plate_number?: string | null } | null
  driver?: { id: number; name?: string | null } | null
  carrier?: { id: number; name?: string | null } | null
}

export interface TransportEmptyReturnState {
  state: TransportEmptyReturnStateCode | string
  state_label?: string
  return_due_date?: string | null
  /** Negative once overdue; null once returned. */
  days_left?: number | null
  delivered_at?: string | null
  delivery_trip_id?: number | null
  empty_trip?: TransportEmptyReturnTripSummary | null
  empty_trips_count?: number
  confirmation?: TransportEmptyReturnConfirmation | null
}

export interface TransportContainerProgressSummary {
  total_containers: number
  unplanned_containers: number
  planned_containers: number
  assigned_containers: number
  moving_containers: number
  at_yard_containers?: number
  delivered_containers: number
  completed_containers: number
  progress_percentage: number
  empty_awaiting_return_containers?: number
  empty_returned_containers?: number
}

export interface TransportContainerProgress {
  applicable: boolean
  containers: TransportContainerProgressRow[]
  summary: TransportContainerProgressSummary
}
