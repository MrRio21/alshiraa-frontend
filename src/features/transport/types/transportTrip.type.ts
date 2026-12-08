import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type {
  TransportOrderCitySummary,
  TransportOrderPlanningPoint,
} from './transportOrder.type'
import type {
  TransportDriverAvailability,
  TransportVehicleAvailability,
} from './transportAvailability.type'
import type {
  TransportContainerProgressSummary,
  TransportTripEmbeddedContainer,
} from './transportTripContainer.type'

/** Stored execution_type on TransportTrip. `rented` is historical only. */
export type TransportTripExecutionType = 'company' | 'external_carrier' | 'rented'

/** Semantic UI value from TransportTripResource.execution_mode. */
export type TransportTripExecutionMode = 'internal' | 'external' | 'rented'

/** Values the new dispatch UI may send as execution_type. */
export type TransportMovementExecutionInput = 'internal' | 'external'

/** `empty_return` = the empty is handed back (line / port / agent — place not tracked). */
export type TransportMovementDestinationType = 'customer' | 'company_yard' | 'external_yard' | 'empty_return'

/** `empty` = a movement after the customer delivery (to our yard or handing the empty back). */
export type TransportTripLegType = 'delivery' | 'empty'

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
  /** Per-container progress (sea-container orders, trips list only). */
  container_summary?: TransportContainerProgressSummary | null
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
  leg_type?: TransportTripLegType | string | null
  leg_type_label?: string | null
  /** Empty legs only: billed to the client as an extra charge. */
  charge_to_client?: boolean
  /** Empty legs to a yard: why the empty was not handed back straight away. */
  empty_yard_reason?: string | null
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
  /** Empty legs only: billed to the client as an extra charge. */
  charge_to_client?: boolean
  /** Required when a delivered container's empty goes to a yard. */
  empty_yard_reason?: string | null
  supplier_cost?: number | null
  carrier_id?: number | null
  driver_id?: number | null
  vehicle_id?: number | null
  company_yard_id?: number | null
  external_yard_name?: string | null
  external_yard_city_id?: number | null
  external_yard_address?: string | null
  external_yard_location_url?: string | null
  pickup_place_id?: number | null
  pickup_location_id?: number | null
  pickup_location_url?: string | null
  delivery_place_id?: number | null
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
  /** Empty legs only — may still change after the trip ends. */
  charge_to_client?: boolean
  /** Empty legs to a yard — can be corrected, never cleared. */
  empty_yard_reason?: string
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

/** Trips history tab — decided on the server. */
export type TransportTripHistoryTab = 'active' | 'completed'

export interface TransportTripHistoryParams {
  tab: TransportTripHistoryTab
  page?: number
  per_page?: number
  search?: string
  client_id?: number
  status?: TransportTripStatus | ''
  created_from?: string
  created_to?: string
  sort_by?: 'created_at' | 'updated_at' | 'transaction_number'
  sort_dir?: 'asc' | 'desc'
}

/** One transaction (shipment) row of GET /transport/trip-history. */
export interface TransportTripHistoryRow {
  shipment_id: number
  transaction_number?: string | null
  bl_number?: string | null
  bayan_number?: string | null
  client?: { id: number; code?: string | null; name?: string | null } | null
  shipment_mode?: string | null
  cargo_form?: string | null
  sea_container: boolean
  settled: boolean
  last_activity_at?: string | null
  /** Every trip of the transaction, newest first. */
  trips: TransportTrip[]
}

export interface TransportTripHistoryCounts {
  active: number
  completed: number
}
