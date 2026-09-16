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
}

export interface TransportContainerProgress {
  applicable: boolean
  containers: TransportContainerProgressRow[]
  summary: TransportContainerProgressSummary
}
