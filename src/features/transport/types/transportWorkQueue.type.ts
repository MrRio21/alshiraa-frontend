import type { PlaceSummary } from '@/features/places/types/place.type'
import type { PaginationParams } from '@/types/api.type'
import type { CargoForm, OperationType, ShipmentMode, ShipmentStage } from '@/features/transport/types/shipment.type'

export type TransportWorkItemStatus = 'new' | 'working'

export interface TransportWorkQueueParty {
  id: number
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
}

export interface TransportWorkQueueUser {
  id: number
  name?: string | null
}

export interface TransportWorkQueueCity {
  id: number
  name_ar?: string | null
  name_en?: string | null
}

export interface TransportWorkQueueContainer {
  id: number
  container_number?: string | null
  container_size?: string | number | null
  container_type?: string | null
  seal_number?: string | null
  gross_weight?: string | number | null
  free_days?: number | null
  last_free_day?: string | null
  return_due_at?: string | null
  current_status?: string | null
  /** Fasah appointment for collecting this container (ISO). */
  fasah_appointment_at?: string | null
  /** false → the container has its own pickup (not the shipment's). */
  uses_shipment_pickup?: boolean
  pickup_place_id?: number | null
  pickup_place?: PlaceSummary | null
  delivery_place_id?: number | null
  delivery_place?: PlaceSummary | null
  pickup_place_type?: PickupPlaceType | null
  pickup_yard_id?: number | null
  pickup_yard?: TransportWorkQueueCity | null
  pickup_city_id?: number | null
  pickup_city?: TransportWorkQueueCity | null
  pickup_location_url?: string | null
  /** false → the container has its own delivery place / recipient. */
  uses_shipment_delivery?: boolean
  delivery_city_id?: number | null
  delivery_city?: TransportWorkQueueCity | null
  location_url?: string | null
  recipient_name?: string | null
  recipient_phone?: string | null
}

/** Where a shipment / container is collected — must match App\Enums\PickupPlaceType. */
export type PickupPlaceType = 'port' | 'yard' | 'city'

export interface TransportWorkQueueCargo {
  is_container_cargo: boolean
  containers_count: number
  /** Earliest container return date (YYYY-MM-DD). */
  return_due_date?: string | null
  /** Containers do not all share the same return date. */
  return_due_mixed?: boolean
  containers?: TransportWorkQueueContainer[] | null
  cargo_description?: string | null
  packages_count?: number | null
  gross_weight?: string | number | null
  net_weight?: string | number | null
  volume_cbm?: string | number | null
  discharged_at?: string | null
}

export interface TransportWorkQueueDelivery {
  pickup_place_id?: number | null
  pickup_place?: PlaceSummary | null
  delivery_place_id?: number | null
  delivery_place?: PlaceSummary | null
  pickup_place_type?: PickupPlaceType | null
  pickup_yard_id?: number | null
  pickup_yard?: TransportWorkQueueCity | null
  pickup_city_id?: number | null
  pickup_city?: TransportWorkQueueCity | null
  pickup_location_url?: string | null
  delivery_notes?: string | null
  delivery_city_id?: number | null
  delivery_city?: TransportWorkQueueCity | null
  location_url?: string | null
  recipient_name?: string | null
  recipient_phone?: string | null
  requested_delivery_at?: string | null
}

export interface TransportWorkQueueReadiness {
  entered_transport_at?: string | null
  entered_transport_by?: TransportWorkQueueUser | null
  waiting_hours?: number | null
  free_days?: number | null
  discharged_at?: string | null
}

export interface TransportWorkQueuePort {
  id: number
  name_ar?: string | null
  name_en?: string | null
  name?: string | null
  city_id?: number | null
  city?: TransportWorkQueueCity | null
}

export interface TransportWorkQueueItem {
  shipment_id: number
  transaction_number?: string | null
  /** The customer's own operation number. */
  client_reference_number?: string | null
  /** The client contract the shipment is billed on. */
  client_contract_id?: number | null
  current_stage?: ShipmentStage | string | null
  operation_type?: OperationType | string | null
  shipment_mode?: ShipmentMode | string | null
  cargo_form?: CargoForm | string | null
  /** Set at intake: 0 normal, 1 high, 2 urgent. */
  priority?: number | null
  bl_number?: string | null
  bayan_number?: string | null
  bayan_date_hijri?: string | null
  port_of_entry_id?: number | null
  port_of_entry?: TransportWorkQueuePort | null
  shipping_line_id?: number | null
  shipping_line?: TransportWorkQueueCity | null
  terminal_id?: number | null
  terminal?: TransportWorkQueueCity | null
  notes?: string | null
  client?: TransportWorkQueueParty | null
  sub_client?: TransportWorkQueueParty | null
  transport_status: TransportWorkItemStatus | string
  transport_status_label?: string | null
  work_started_at?: string | null
  work_started_by?: TransportWorkQueueUser | null
  expected_departure_at?: string | null
  expected_departure_updated_at?: string | null
  expected_departure_updated_by?: TransportWorkQueueUser | null
  cargo: TransportWorkQueueCargo
  delivery: TransportWorkQueueDelivery
  readiness: TransportWorkQueueReadiness
  created_at?: string | null
  updated_at?: string | null
}

export interface TransportWorkQueueListParams extends PaginationParams {
  search?: string
  status?: TransportWorkItemStatus | ''
  shipment_mode?: ShipmentMode | ''
  cargo_form?: CargoForm | string
  client_id?: number
  sub_client_id?: number
  priority?: number
  /** Only shipments with no (non-cancelled) transport order yet. */
  without_order?: boolean
  /**
   * Page tab, resolved by the API. `all` returns every registered shipment
   * (any stage, completed included).
   */
  tab?: 'new' | 'order' | 'working' | 'at_yard' | 'completed' | 'all'
}

export interface SetExpectedDeparturePayload {
  expected_departure_at: string | null
}
