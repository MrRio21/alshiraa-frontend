import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { CargoCategory } from '@/features/contracts/types/contract.type'
import type { TransportExecutionType } from './transportRequest.type'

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
}

export interface TransportOrderPlanningPoint {
  city_id?: number | null
  city?: TransportOrderCitySummary | null
  location_id?: number | null
  location?: TransportOrderPlanningLocation | null
  location_url?: string | null
  notes?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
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

/** Backend-only evaluation. Frontend must not derive `ready` locally. */
export interface TransportOrderBillingReadiness {
  ready: boolean
  missing_requirements: string[]
  details?: Record<string, unknown> | null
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
  containers?: TransportOrderContainerSummary[] | null
  cargo_category?: CargoCategory | string | null
  cargo_description?: string | null
  quantity?: number | string | null
  weight_kg?: number | string | null
  execution_type?: TransportExecutionType | string | null
  execution_type_label?: string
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
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}

export interface CreateTransportOrderPayload {
  transport_request_id: number
  execution_type?: TransportExecutionType
  client_contract_id?: number | null
  customer_price?: number | null
  currency_code?: string | null
  notes?: string | null
}

/** Operational path: POST /transport/orders — no Transport Request. */
export interface CreateTransportOrderFromShipmentPayload {
  shipment_id: number
  pickup_city_id?: number
  delivery_city_id?: number
  pickup_location_id?: number | null
  delivery_location_id?: number | null
  pickup_location_url?: string | null
  location_url?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
}

export type UpdateTransportOrderPayload = Partial<{
  notes: string | null
  customer_price: number | null
  currency_code: string | null
  client_contract_id: number | null
}>

export interface AssignTransportOrderPayload {
  driver_id: number
  vehicle_id: number
  assigned_to?: number | null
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
    container_number?: string | null
  } | null
}

export interface AttachTransportOrderContainerPayload {
  shipment_container_id: number
}
