import type { ShipmentDeliveryDetail } from './clearanceWorkflow.type'
import type { ShipmentStage } from './shipment.type'

/** Follow-up Delivery Order status from GET/PUT `/follow-up/delivery-order`. */
export type FollowUpDeliveryOrderStatusCode = 'not_linked' | 'linked'
export type FollowUpDeliveryOrderStatus =
  | FollowUpDeliveryOrderStatusCode
  | 0
  | 1
  | '0'
  | '1'

/** Bulk cutting status on PUT `/shipments/{id}/follow-up`. */
export type FollowUpCuttingStatus = 'not_started' | 'in_progress' | 'completed'

export interface FollowUpLookupStatus {
  id: number
  name?: string
  name_ar?: string
  name_en?: string | null
}

/** Nested `delivery_order` on GET `/shipments/{id}/follow-up`. */
export interface FollowUpNestedDeliveryOrder {
  status: FollowUpDeliveryOrderStatus | null
  delivery_order_status?: FollowUpDeliveryOrderStatus | null
  delivery_order_number: string | null
  agent_id: number | null
  issued_at: string | null
  expires_at: string | null
  linked_at: string | null
  linked_by: number | null
  notes: string | null
  container_return_email: string | null
  container_return_date?: string | null
}

/**
 * Canonical Follow-up snapshot — GET/PUT `/shipments/{id}/follow-up`
 * (`ShipmentFollowUpResource`).
 */
export interface ShipmentFollowUp {
  shipment_id: number
  current_stage: ShipmentStage | string | null
  bayan_number: string | null
  clearance_status_id: number | null
  clearance_status?: FollowUpLookupStatus | null
  vessel_status_id: number | null
  vessel_status?: FollowUpLookupStatus | null
  follow_up_expected_arrival_at: string | null
  expected_arrival_date?: string | null
  has_storage_fees?: boolean | null
  storage_start_date?: string | null
  cutting_status: FollowUpCuttingStatus | null
  delivery_order: FollowUpNestedDeliveryOrder
  delivery_detail?: ShipmentDeliveryDetail | null
}

/** PUT `/shipments/{id}/follow-up` — all fields optional / partial. */
export interface UpdateShipmentFollowUpInput {
  clearance_status_id?: number | null
  follow_up_expected_arrival_at?: string | null
  vessel_status_id?: number | null
  cutting_status?: FollowUpCuttingStatus | null
  has_storage_fees?: boolean
  storage_start_date?: string | null
}

/**
 * Canonical Follow-up Delivery Order — GET/PUT `/shipments/{id}/follow-up/delivery-order`
 * (`ShipmentDeliveryOrderResource`).
 */
export interface FollowUpDeliveryOrder {
  id: number
  shipment_id: number
  delivery_order_number: string | null
  agent_id: number | null
  agent?: { id: number; name_ar?: string; name_en?: string | null; name?: string } | null
  status: FollowUpDeliveryOrderStatus | null
  issued_at: string | null
  expires_at: string | null
  linked_at: string | null
  linked_by: number | null
  notes: string | null
  container_return_email?: string | null
  container_return_date?: string | null
  source?: string | null
  deprecated?: boolean
  created_at?: string
  updated_at?: string
}

/** PUT `/shipments/{id}/follow-up/delivery-order`. `linked_at` / `linked_by` are backend-stamped. */
export interface UpdateFollowUpDeliveryOrderInput {
  status?: FollowUpDeliveryOrderStatusCode | 0 | 1
  delivery_order_number?: string | null
  agent_id?: number | null
  issued_at?: string | null
  expires_at?: string | null
  notes?: string | null
  container_return_email?: string | null
  container_return_date?: string | null
}
