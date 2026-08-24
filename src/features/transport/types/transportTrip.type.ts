import type { BaseEntity, PaginationParams } from '@/types/api.type'

export type TransportTripStatus =
  | 'planned'
  | 'assigned'
  | 'heading_to_pickup'
  | 'at_pickup'
  | 'loaded'
  | 'port_exited'
  | 'in_transit'
  | 'arrived'
  | 'delivered'
  | 'completed'
  | 'cancelled'

export interface TransportTripOrderSummary {
  id: number
  order_number: string
  status?: string | null
  status_label?: string
  client?: {
    id: number
    code?: string | null
    name?: string | null
    name_ar?: string | null
  } | null
  shipment?: {
    id: number
    shipment_number?: string | null
    transaction_number?: string | null
    bl_number?: string | null
  } | null
}

export interface TransportTripDriverSummary {
  id: number
  driver_code?: string | null
  name_ar?: string | null
  name?: string | null
  phone?: string | null
  is_active?: boolean
}

export interface TransportTripVehicleSummary {
  id: number
  vehicle_code?: string | null
  plate_number?: string | null
  plate_type?: string | null
  is_active?: boolean
}

export interface TransportTripUserSummary {
  id: number
  name: string
}

export interface TransportTripStatusLog {
  id: number
  from_status?: TransportTripStatus | string | null
  to_status: TransportTripStatus | string
  from_status_label?: string
  to_status_label?: string
  notes?: string | null
  created_at: string
  created_by?: number | null
  created_by_user?: TransportTripUserSummary | null
}

export interface TransportTrip extends BaseEntity {
  trip_number: string
  transport_order_id: number
  transport_order?: TransportTripOrderSummary | null
  driver_id?: number | null
  driver?: TransportTripDriverSummary | null
  vehicle_id?: number | null
  vehicle?: TransportTripVehicleSummary | null
  is_assigned?: boolean
  status: TransportTripStatus
  status_label?: string
  planned_start_at?: string | null
  notes?: string | null
  cancellation_reason?: string | null
  has_pod?: boolean
  status_logs_count?: number
  latest_status_log?: TransportTripStatusLog | null
  created_by?: number | null
  updated_by?: number | null
  created_by_user?: TransportTripUserSummary | null
  updated_by_user?: TransportTripUserSummary | null
}

export type TransportTripListItem = TransportTrip
export type TransportTripDetails = TransportTrip

export interface TransportTripListParams extends Omit<PaginationParams, 'status'> {
  search?: string
  transport_order_id?: number
  shipment_id?: number
  client_id?: number
  driver_id?: number
  vehicle_id?: number
  status?: TransportTripStatus | ''
  assigned?: 0 | 1
  created_from?: string
  created_to?: string
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}

export interface CreateTransportTripPayload {
  transport_order_id: number
  planned_start_at?: string | null
  notes?: string | null
  driver_id?: number | null
  vehicle_id?: number | null
}

export interface UpdateTransportTripPayload {
  planned_start_at?: string | null
  notes?: string | null
}

export interface AssignTransportTripPayload {
  driver_id: number
  vehicle_id: number
}

export interface TransitionTransportTripPayload {
  status: TransportTripStatus
  notes?: string | null
}

export interface CancelTransportTripPayload {
  notes?: string | null
}
