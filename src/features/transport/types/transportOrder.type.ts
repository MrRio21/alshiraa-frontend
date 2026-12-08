import type { PlaceSummary } from '@/features/places/types/place.type'
import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { CargoCategory } from '@/features/contracts/types/contract.type'

export type TransportExecutionType = 'company' | 'external'

export type TransportOrderStatus =
  | 'draft'
  | 'ready'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'

export type TransportOrderSource = 'shipment_queue' | 'transport_request'

export interface TransportOrderShipmentSummary {
  id: number
  shipment_number?: string | null
  transaction_number?: string | null
  bl_number?: string | null
  current_stage?: string | null
  cargo_form?: string | null
  shipment_mode?: string | null
}

export interface TransportOrderRequestSummary {
  id: number
  request_number?: string | null
  status?: string | null
}

export type TransportContainerOperationalStatus =
  | 'unplanned'
  | 'planned'
  | 'assigned'
  | 'moving'
  | 'at_yard'
  | 'delivered'
  | 'completed'

export interface TransportOrderContainerSummary {
  id: number
  shipment_container_id?: number | null
  container_number?: string | null
  created_at?: string | null
}

export interface TransportOrderClientSummary {
  id: number
  code?: string | null
  name?: string | null
  name_ar?: string | null
}

export interface TransportOrderCitySummary {
  id: number
  name_ar?: string | null
  name_en?: string | null
  code?: string | null
}

export interface TransportOrderContractSummary {
  id: number
  contract_number?: string | null
}

export interface TransportOrderUserSummary {
  id: number
  name: string
}

export interface TransportOrderPlanningLocation {
  id: number
  location_code?: string | null
  name?: string | null
  name_ar?: string | null
  name_en?: string | null
  location_type?: number | string | null
  location_type_label?: string | null
  city?: string | null
  address?: string | null
  instructions?: string | null
}

export interface TransportOrderPlanningPoint {
  place_id?: number | null
  place?: PlaceSummary | null
  city_id?: number | null
  city?: TransportOrderCitySummary | null
  location_id?: number | null
  location?: TransportOrderPlanningLocation | null
  location_url?: string | null
  notes?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
}

/** Nested pickup/delivery block from GET /transport-orders/{order}/containers */
export interface TransportOrderContainerPlanningPoint {
  place_id?: number | null
  place?: PlaceSummary | null
  city_id?: number | null
  city?: TransportOrderCitySummary | null
  location_id?: number | null
  location?: TransportOrderPlanningLocation | null
  location_url?: string | null
  uses_order_defaults?: boolean
}

export interface TransportOrderCostSummary {
  order_id?: number
  customer_price: string | number | null
  contract_minimum_price: string | number | null
  carrier_cost?: string | number | null
  approved_expenses_total: string | number | null
  pending_expenses_total?: string | number | null
  cancelled_expenses_total?: string | number | null
  margin_before_other_costs: string | number | null
  currency_code: string | null
  expense_count: number
  calculated_at?: string | null
}

/** A container whose empty holds the final invoice. */
export interface TransportBillingEmptyReturnItem {
  shipment_container_id: number
  container_number?: string | null
  state: string
  state_label?: string | null
}

/** A manager let the order be invoiced before its empties were complete. */
export interface TransportBillingEmptyReturnOverride {
  at?: string | null
  by?: { id: number; name?: string | null } | null
  reason?: string | null
}

export interface TransportBillingEmptyReturns {
  /** Not handed back yet (at the customer, on the way, or in our yard). */
  pending: TransportBillingEmptyReturnItem[]
  /** Handed back without the return proof. */
  proof_missing: TransportBillingEmptyReturnItem[]
  override: TransportBillingEmptyReturnOverride | null
}

export interface TransportOrderBillingReadinessDetails extends Record<string, unknown> {
  empty_returns?: TransportBillingEmptyReturns
}

/** Backend-only evaluation. Frontend must not derive `ready` locally. */
export interface TransportOrderBillingReadiness {
  ready: boolean
  missing_requirements: string[]
  details?: TransportOrderBillingReadinessDetails | null
}

export interface TransportOrder extends BaseEntity {
  order_number: string
  creation_source?: TransportOrderSource | string | null
  transport_request_id?: number | null
  transport_request?: TransportOrderRequestSummary | null
  shipment_id?: number | null
  shipment?: TransportOrderShipmentSummary | null
  client_id?: number | null
  client?: TransportOrderClientSummary | null
  sub_client_id?: number | null
  sub_client?: TransportOrderClientSummary | null
  pickup_place_id?: number | null
  delivery_place_id?: number | null
  pickup_city_id?: number | null
  pickup_city?: TransportOrderCitySummary | null
  delivery_city_id?: number | null
  delivery_city?: TransportOrderCitySummary | null
  pickup?: TransportOrderPlanningPoint | null
  delivery?: TransportOrderPlanningPoint | null
  pickup_location_id?: number | null
  delivery_location_id?: number | null
  pickup_location_url?: string | null
  location_url?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
  containers?: TransportOrderContainer[] | null
  cargo_category?: CargoCategory | string | null
  cargo_description?: string | null
  quantity?: number | string | null
  weight_kg?: number | string | null
  execution_type?: TransportExecutionType | string | null
  execution_type_label?: string
  carrier_id?: number | null
  carrier?: { id: number; code?: string | null; name?: string | null } | null
  priority?: number | null
  required_pickup_at?: string | null
  required_delivery_at?: string | null
  instructions?: string | null
  client_contract_id?: number | null
  contract?: TransportOrderContractSummary | null
  contract_minimum_price?: number | string | null
  customer_price?: number | string | null
  currency_code?: string | null
  status: TransportOrderStatus
  status_label?: string
  notes?: string | null
  cancellation_reason?: string | null
  assigned_to?: number | null
  assigned_to_user?: TransportOrderUserSummary | null
  trips_count?: number
  has_active_trip?: boolean
  /** A trip on the order moved or finished — the order can no longer be cancelled. */
  has_started_trip?: boolean
  /** Earliest return date of this order's containers (YYYY-MM-DD). */
  containers_return_due_date?: string | null
  /** The order's containers do not all share the same return date. */
  containers_return_due_mixed?: boolean
  /** Number of containers on the order (list endpoint). */
  containers_count?: number
  created_by?: number | null
  updated_by?: number | null
  created_by_user?: TransportOrderUserSummary | null
  updated_by_user?: TransportOrderUserSummary | null
}

export type TransportOrderListItem = TransportOrder
export type TransportOrderDetails = TransportOrder

export interface TransportOrderListParams extends Omit<PaginationParams, 'status'> {
  search?: string
  status?: TransportOrderStatus | ''
  shipment_id?: number
  client_id?: number
  transport_request_id?: number
  cargo_category?: CargoCategory | string
  creation_source?: string
  /** 0 normal · 1 high · 2 urgent */
  priority?: number
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}

/** Operational path: POST /transport/orders — planning defaults only, no selling price. */
export interface CreateTransportOrderFromShipmentPayload {
  shipment_id: number
  /** Omitted → the shipment's places. */
  pickup_place_id?: number
  delivery_place_id?: number
  pickup_location_id?: number | null
  delivery_location_id?: number | null
  pickup_location_url?: string | null
  location_url?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null

  execution_type?: TransportExecutionType
  carrier_id?: number
  /** 0 normal · 1 high · 2 urgent */
  priority?: number
  required_pickup_at?: string | null
  required_delivery_at?: string | null
  instructions?: string
  notes?: string
}

/** Order-level default planning fields accepted by PUT /transport-orders/{id}. */
export type UpdateTransportOrderPlanningPayload = {
  pickup_place_id: number
  delivery_place_id: number
  pickup_location_id?: number | null
  delivery_location_id?: number | null
  pickup_location_url?: string | null
  location_url?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
}

/**
 * Transport UI sends planning fields only.
 * `customer_price` remains optional for Finance type compatibility; the current
 * backend update request ignores order-level selling price.
 */
export type UpdateTransportOrderPayload = Partial<
  UpdateTransportOrderPlanningPayload & {
    notes: string | null
    /** 0 normal · 1 high · 2 urgent — the backend only applies it while draft / ready. */
    priority: number
    customer_price: number | null
    currency_code: string | null
  }
>

export interface AssignTransportOrderPayload {
  driver_id: number
  vehicle_id: number
}

export interface CancelTransportOrderPayload {
  cancellation_reason: string
}

export interface MarkReadyTransportOrderPayload {
  notes?: string | null
}

export interface TransportOrderContainer extends BaseEntity {
  transport_order_id: number
  shipment_container_id: number
  container_number?: string | null
  shipment_container?: {
    id: number
    shipment_id?: number | null
    container_number?: string | null
    container_size?: string | null
    container_type?: string | null
    /** Port (Fasah) appointment for collecting the container (ISO). */
    fasah_appointment_at?: string | null
  } | null
  customer_price?: string | number | null
  /** Backend: caller has price/update permission and the movement has not started. */
  can_edit_price?: boolean
  /** Present only when the caller may see contract rates. Never display in Transport UI. */
  contract_minimum_price?: string | number | null
  pickup?: TransportOrderContainerPlanningPoint | null
  delivery?: TransportOrderContainerPlanningPoint | null
  receiver_name?: string | null
  receiver_phone?: string | null
  uses_order_receiver_defaults?: boolean
  operational_status?: TransportContainerOperationalStatus | string | null
}

export interface AttachTransportOrderContainerPayload {
  shipment_container_id: number
}

/** PATCH /transport-orders/{order}/containers/{container} — send only changed fields. */
export interface UpdateTransportOrderContainerPlanningPayload {
  pickup_place_id?: number | null
  pickup_location_id?: number | null
  pickup_location_url?: string | null
  delivery_place_id?: number | null
  delivery_location_id?: number | null
  location_url?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
}

/** PATCH /transport-orders/{order}/containers/{container}/price */
export interface UpdateTransportOrderContainerPricePayload {
  customer_price: number
}
