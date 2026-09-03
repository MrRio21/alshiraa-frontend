import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { TransportOrderPlanningPoint } from './transportOrder.type'
import type {
  TransportDriverAvailability,
  TransportVehicleAvailability,
} from './transportAvailability.type'
import type { TransportTripEmbeddedContainer } from './transportTripContainer.type'

/** Current V1 execution: planned → heading_to_pickup → in_transit → delivered → completed.
 *  assigned / at_pickup / loaded / port_exited / arrived are retired, kept for historical records. */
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
  execution_type?: string | null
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
    bayan_number?: string | null
    cargo_form?: string | null
    shipment_mode?: string | null
  } | null
  weight_kg?: number | string | null
  quantity?: number | string | null
}

export interface TransportTripDriverSummary {
  id: number
  driver_code?: string | null
  name_ar?: string | null
  name?: string | null
  phone?: string | null
  driver_type?: string | null
  is_active?: boolean
}

export interface TransportTripVehicleSummary {
  id: number
  vehicle_code?: string | null
  plate_number?: string | null
  plate_type?: string | null
  ownership_type?: string | null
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
  occurred_at?: string | null
  created_at: string
  changed_by?: number | null
  changed_by_user?: TransportTripUserSummary | null
  created_by?: number | null
  created_by_user?: TransportTripUserSummary | null
}

export interface TransportTrip extends BaseEntity {
  trip_number: string
  transport_order_id: number
  transport_order?: TransportTripOrderSummary | null
  pickup?: TransportOrderPlanningPoint | null
  delivery?: TransportOrderPlanningPoint | null
  driver_id?: number | null
  driver?: TransportTripDriverSummary | null
  vehicle_id?: number | null
  vehicle?: TransportTripVehicleSummary | null
  is_assigned?: boolean
  status: TransportTripStatus
  status_label?: string
  client_status_label?: string
  containers_count?: number
  containers?: TransportTripEmbeddedContainer[] | null
  driver_availability?: TransportDriverAvailability | null
  vehicle_availability?: TransportVehicleAvailability | null
  planned_start_at?: string | null
  planned_pickup_at?: string | null
  planned_delivery_at?: string | null
  expected_return_at?: string | null
  notes?: string | null
  cancellation_reason?: string | null
  has_pod?: boolean
  pod_status?: 'none' | 'draft' | 'finalized' | string | null
  pod_required?: boolean
  actual_start_at?: string | null
  actual_arrival_pickup_at?: string | null
  actual_pickup_at?: string | null
  port_arrived_at?: string | null
  loaded_at?: string | null
  port_exited_at?: string | null
  arrived_at?: string | null
  delivered_at?: string | null
  completed_at?: string | null
  expected_departure_at?: string | null
  departure_delay_minutes?: number | null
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
  container_ids?: number[]
}

export interface UpdateTransportTripPayload {
  planned_start_at?: string | null
  notes?: string | null
}

export interface AssignTransportTripPayload {
  driver_id?: number | null
  vehicle_id?: number | null
}

export interface TransitionTransportTripPayload {
  status: TransportTripStatus
  notes?: string | null
  occurred_at?: string | null
}

export interface CancelTransportTripPayload {
  notes?: string | null
}
