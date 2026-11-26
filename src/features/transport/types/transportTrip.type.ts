import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type {
  TransportOrderCitySummary,
  TransportOrderPlanningPoint,
} from './transportOrder.type'
import type {
  TransportDriverAvailability,
  TransportVehicleAvailability,
} from './transportAvailability.type'
import type { TransportTripEmbeddedContainer } from './transportTripContainer.type'

/** Stored execution_type on TransportTrip. `rented` is historical only. */
export type TransportTripExecutionType = 'company' | 'external_carrier' | 'rented'

/** Semantic UI value from TransportTripResource.execution_mode. */
export type TransportTripExecutionMode = 'internal' | 'external' | 'rented'

/** Values the new dispatch UI may send as execution_type. */
export type TransportMovementExecutionInput = 'internal' | 'external'

export type TransportMovementDestinationType = 'customer' | 'company_yard' | 'external_yard'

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
  | 'at_yard'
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
    current_stage?: string | null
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

export interface TransportTripCarrierSupplierSummary {
  id: number
  code?: string | null
  name?: string | null
  name_ar?: string | null
  name_en?: string | null
}

export interface TransportTripCarrierSummary {
  id: number
  carrier_code?: string | null
  name?: string | null
  name_ar?: string | null
  is_active?: boolean
  supplier_id?: number | null
  supplier?: TransportTripCarrierSupplierSummary | null
}

export interface TransportTripCompanyYardSummary {
  id: number
  code?: string | null
  name?: string | null
  city_id?: number | null
  city?: TransportOrderCitySummary | null
}

export interface TransportTripExternalYard {
  name?: string | null
  city_id?: number | null
  address?: string | null
  location_url?: string | null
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
  trailer_id?: number | null
  trailer?: TransportTripVehicleSummary | null
  carrier_id?: number | null
  carrier?: TransportTripCarrierSummary | null
  execution_type?: TransportTripExecutionType | string | null
  execution_mode?: TransportTripExecutionMode | string | null
  destination_type?: TransportMovementDestinationType | string | null
  sequence?: number | null
  supplier_cost?: number | string | null
  company_yard_id?: number | null
  company_yard?: TransportTripCompanyYardSummary | null
  external_yard?: TransportTripExternalYard | null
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
  /** Receiver-signed POD copy uploaded. */
  pod_signed?: boolean
  pod_required?: boolean
  currency_code?: string | null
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
  execution_type?: TransportMovementExecutionInput | TransportTripExecutionType | string
  destination_type?: TransportMovementDestinationType
  carrier_id?: number | null
  supplier_cost?: number | null
}

/** POST /transport-orders/{order}/containers/{container}/movements */
export interface CreateTransportContainerMovementPayload {
  execution_type: TransportMovementExecutionInput
  destination_type?: TransportMovementDestinationType
  supplier_cost?: number | null
  carrier_id?: number | null
  driver_id?: number | null
  vehicle_id?: number | null
  company_yard_id?: number | null
  external_yard_name?: string | null
  external_yard_city_id?: number | null
  external_yard_address?: string | null
  external_yard_location_url?: string | null
  pickup_city_id?: number | null
  pickup_location_id?: number | null
  pickup_location_url?: string | null
  delivery_city_id?: number | null
  delivery_location_id?: number | null
  location_url?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
  notes?: string | null
  planned_start_at?: string | null
}

export interface UpdateTransportTripPayload {
  planned_start_at?: string | null
  notes?: string | null
}

export interface AssignTransportTripPayload {
  driver_id?: number | null
  vehicle_id?: number | null
  carrier_id?: number | null
}

export interface TransitionTransportTripPayload {
  status: TransportTripStatus
  notes?: string | null
  occurred_at?: string | null
}

export interface CancelTransportTripPayload {
  notes?: string | null
}
