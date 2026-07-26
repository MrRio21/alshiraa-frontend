import type { BaseEntity, PaginationParams } from '@/types/api.type'

// ── Enums (integer values from Backend) ─────────────────────────────────────

export enum TransportOrderStatus {
  Draft = 0,
  Ready = 1,
  Assigned = 2,
  InProgress = 3,
  Completed = 4,
  Cancelled = 5,
}

export enum TransportBillingStatus {
  NotReady = 0,
  Ready = 1,
  Invoiced = 2,
}

export enum TransportExecutionType {
  Company = 0,
  ExternalCarrier = 1,
}

export enum TransportScope {
  Internal = 0,
  External = 1,
}

export enum TransportOrderPriority {
  Normal = 0,
  High = 1,
  Urgent = 2,
}

// ── Nested summaries ──────────────────────────────────────────────────────────

export interface TransportOrderShipmentSummary {
  id: number
  transaction_number?: string | null
  bl_number?: string | null
}

export interface TransportOrderContainerSummary {
  id: number
  container_number?: string | null
}

export interface TransportOrderClientSummary {
  id: number
  client_code?: string | null
  name?: string | null
}

export interface TransportOrderSubClientSummary {
  id: number
  name?: string | null
}

export interface TransportOrderLocationSummary {
  id: number
  location_code?: string | null
  name?: string | null
}

export interface TransportOrderUserSummary {
  id: number
  name: string
}

export interface TransportOrderPodState {
  pod_required_delivered_trips: number
  pods_recorded: number
  pdfs_generated: number
}

export type TransportBillingReadinessStatus = 'ready' | 'not_ready'

export type TransportBillingBlockerCode =
  | 'order_cancelled'
  | 'order_not_completed'
  | 'already_invoiced'
  | 'customer_price_missing'
  | 'no_delivered_trip'
  | 'active_trips_exist'
  | 'pod_missing'
  | 'pod_pdf_missing'
  | 'pending_expenses'

export interface TransportOrderBillingSummary {
  status: TransportBillingReadinessStatus
  blockers: TransportBillingBlockerCode[]
  customer_price: string
  total_transport_cost: string
  margin: string
  pod_state: TransportOrderPodState
  active_trip_count: number
  pending_expense_count: number
}

// ── Core entities ─────────────────────────────────────────────────────────────

export interface TransportOrder extends BaseEntity {
  order_number: string
  shipment_id: number
  shipment?: TransportOrderShipmentSummary | null
  container_id?: number | null
  container?: TransportOrderContainerSummary | null
  client_id: number
  client?: TransportOrderClientSummary | null
  sub_client_id?: number | null
  sub_client?: TransportOrderSubClientSummary | null
  pickup_location_id?: number | null
  pickup_location?: TransportOrderLocationSummary | null
  delivery_location_id?: number | null
  delivery_location?: TransportOrderLocationSummary | null
  execution_type: TransportExecutionType
  execution_type_label?: string
  transport_scope: TransportScope
  transport_scope_label?: string
  cargo_description?: string | null
  quantity?: number | string | null
  weight_kg?: number | string | null
  required_pickup_at?: string | null
  required_delivery_at?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
  warehouse_contact_name?: string | null
  warehouse_contact_phone?: string | null
  customer_price?: number | string | null
  currency_code?: string | null
  priority: TransportOrderPriority
  priority_label?: string
  status: TransportOrderStatus
  status_label?: string
  billing_status: TransportBillingStatus
  billing_status_label?: string
  instructions?: string | null
  notes?: string | null
  assigned_to?: number | null
  assigned_to_user?: TransportOrderUserSummary | null
  trips_count?: number
  has_active_trip?: boolean
  billing_summary?: TransportOrderBillingSummary | null
  created_by?: number | null
  updated_by?: number | null
  created_by_user?: TransportOrderUserSummary | null
  updated_by_user?: TransportOrderUserSummary | null
}

export type TransportOrderListItem = TransportOrder
export type TransportOrderDetails = TransportOrder

// ── List params (confirmed by Postman + TransportOrderRepository) ─────────────

export interface TransportOrderListParams extends Omit<PaginationParams, 'status'> {
  search?: string
  status?: TransportOrderStatus | number
  billing_status?: TransportBillingStatus | number
  execution_type?: TransportExecutionType | number
  transport_scope?: TransportScope | number
  client_id?: number
  shipment_id?: number
  container_id?: number
  sub_client_id?: number
  assigned_to?: number
  priority?: TransportOrderPriority | number
  ready?: boolean
  required_pickup_from?: string
  required_pickup_to?: string
  required_delivery_from?: string
  required_delivery_to?: string
  created_from?: string
  created_to?: string
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}

// ── Payloads ──────────────────────────────────────────────────────────────────

export interface CreateTransportOrderPayload {
  shipment_id: number
  container_id?: number | null
  client_id?: number | null
  sub_client_id?: number | null
  pickup_location_id?: number | null
  delivery_location_id?: number | null
  execution_type?: TransportExecutionType | number
  transport_scope?: TransportScope | number
  cargo_description?: string | null
  quantity?: number | null
  weight_kg?: number | null
  required_pickup_at?: string | null
  required_delivery_at?: string | null
  receiver_name?: string | null
  receiver_phone?: string | null
  warehouse_contact_name?: string | null
  warehouse_contact_phone?: string | null
  customer_price?: number | null
  currency_code?: string | null
  priority?: TransportOrderPriority | number
  instructions?: string | null
  notes?: string | null
  assigned_to?: number | null
}

export type UpdateTransportOrderPayload = Partial<CreateTransportOrderPayload>

export interface AssignTransportOrderPayload {
  assigned_to: number
}

export interface CancelTransportOrderPayload {
  cancellation_reason: string
}

export interface MarkReadyTransportOrderPayload {
  notes?: string | null
}

export type EvaluateBillingReadinessResponse = TransportOrderDetails
