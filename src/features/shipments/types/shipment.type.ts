import type { BaseEntity, PaginatedResponse, PaginationParams } from '@/types/api.type'
import type { Client } from '@/features/clients/types/client.type'
import type { ClientBranch } from '@/features/client-branches/types/clientBranch.type'
import type { CargoCategory } from '@/features/contracts/types/contract.type'

/** Backend OperationType */
export type OperationType = 'import' | 'export' | 'transit'

/** Backend ShipmentMode */
export type ShipmentMode = 'sea' | 'air' | 'land'

/** Backend CargoForm */
export type CargoForm =
  | 'container'
  | 'bulk'
  | 'general_cargo'
  | 'air_cargo'
  | 'land_cargo'

/** Backend ShipmentStage */
export type ShipmentStage =
  | 'operation'
  | 'entry'
  | 'follow_up'
  | 'transport'
  | 'yard'
  | 'closure'
  | 'closed'
  | 'settled'
  | 'cancelled'

/** Backend ShipmentLifecycleStatus */
export type ShipmentLifecycleStatus = 'open' | 'closed' | 'cancelled'

/** Backend BayanStatus */
export type BayanStatus = 'preliminary' | 'final'

/** Backend ContainerStatus */
export type ShipmentContainerStatus =
  | 'registered'
  | 'at_port'
  | 'loaded'
  | 'with_customer'
  | 'empty'
  | 'returned'
  | 'closed'

export interface NamedEntity {
  id: number
  code?: string | null
  name_ar?: string
  name_en?: string | null
  name?: string
  percentage?: number | string | null
}

/** Nested `assigned_representative` on ShipmentResource when the relation is loaded. */
export interface AssignedRepresentative {
  id: number
  name?: string
  name_ar?: string
  name_en?: string | null
  email?: string
}

/** ShipmentDocumentResource rows filtered to the seeded shipping B/L type. */
export interface ShippingBlDocument {
  id: number
  shipment_id?: number
  document_type_id?: number | null
  document_type?: {
    id: number
    code: string
    name_ar: string
    name_en: string
    module_name?: string | null
    is_active?: boolean
  } | null
  file_path?: string | null
  file_url?: string | null
  original_name?: string | null
  mime_type?: string | null
  file_size?: number | null
  is_client_visible?: boolean
  uploaded_by?: number | null
  created_at?: string
  updated_at?: string
}

export interface AppliedContractPrice {
  id: number
  client_contract_id: number
  contract_clearance_rate_id: number | null
  cargo_category: CargoCategory
  container_count: number | null
  base_price_snapshot: number | string
  additional_container_price_snapshot: number | string | null
  calculated_clearance_price: number | string
  applied_at: string | null
  applied_by: number | null
}

export interface ShipmentContractPrice extends AppliedContractPrice {
  shipment_id: number
  created_at?: string
  updated_at?: string
}

export interface ShipmentContractSummary {
  id: number
  contract_number: string
  status: string
  start_date: string
  end_date: string
}

export interface ShipmentContainer extends BaseEntity {
  shipment_id: number
  container_number: string
  container_size: string | null
  container_type: string | null
  seal_number: string | null
  gross_weight: number | string | null
  free_days: number | null
  last_free_day: string | null
  return_due_at: string | null
  return_due_date?: string | null
  current_status: ShipmentContainerStatus | string
  notes: string | null
}

export interface CreateShipmentContainerInput {
  container_number: string
  container_size?: string | null
  container_type?: string | null
  seal_number?: string | null
  gross_weight?: number | null
  free_days?: number | null
  last_free_day?: string | null
  return_due_at?: string | null
  return_due_date?: string | null
  current_status?: ShipmentContainerStatus
  notes?: string | null
}

export type UpdateShipmentContainerInput = Partial<CreateShipmentContainerInput>

export interface ApplyContractPriceInput {
  client_contract_id?: number | null
  cargo_category: CargoCategory
  container_count?: number | null
}

/** Backend ShipmentResource V5 */
export interface Shipment extends BaseEntity {
  transaction_number: string
  /** @deprecated V5 uses transaction_number — optional alias for legacy UI */
  shipment_number?: string | null
  operation_type: OperationType
  shipment_mode: ShipmentMode
  cargo_form: CargoForm
  current_stage: ShipmentStage
  lifecycle_status: ShipmentLifecycleStatus

  client_id: number
  client?: Pick<Client, 'id' | 'code' | 'name_ar' | 'name_en' | 'attachments'> | null
  sub_client_id: number | null
  sub_client?: Pick<ClientBranch, 'id' | 'name_ar' | 'name_en'> | null
  client_contract_id: number | null
  contract?: ShipmentContractSummary | null
  applied_contract_price?: AppliedContractPrice | null

  client_follow_up_user_id?: number | null
  client_follow_up_user?: { id: number; name: string; email?: string } | null
  current_assignee_id?: number | null
  current_assignee?: { id: number; name: string; email?: string } | null
  /** Open assignment start time from Backend; not the shipment created_at. */
  current_assignment_started_at?: string | null

  /** Backend-owned Representative auto-assignment (always on ShipmentResource). */
  assigned_representative_id?: number | null
  /** Present when `assignedRepresentative` is eager-loaded; null when unassigned. */
  assigned_representative?: AssignedRepresentative | null

  bl_number: string | null
  secondary_bl_number?: string | null
  /**
   * Existing shipment B/L files from ShipmentResource — array when `documents` is loaded
   * and the viewer is allowed to see them. Do not upload a second copy.
   */
  shipping_bl_documents?: ShippingBlDocument[]
  transport_required?: boolean | null
  transport_skipped_at?: string | null
  transport_skipped_by?: number | null
  transport?: ShipmentTransportRequirement | null
  transaction_date: string | null

  port_of_loading_id: number | null
  port_of_loading?: NamedEntity | null
  port_of_entry_id: number | null
  port_of_entry?: NamedEntity | null
  terminal_id: number | null
  terminal?: NamedEntity | null

  supplier_id: number | null
  supplier?: NamedEntity | null
  freight_forwarder_id: number | null
  freight_forwarder?: NamedEntity | null
  agent_id: number | null
  agent?: NamedEntity | null
  broker_id: number | null
  broker?: NamedEntity | null
  shipping_line_id: number | null
  shipping_line?: NamedEntity | null

  gross_weight: number | string | null
  net_weight: number | string | null
  packages_count: number | null
  volume_cbm: number | string | null
  /** Canonical V5 date field */
  expected_arrival_date?: string | null
  /** @deprecated alias — Backend maps this to expected_arrival_date */
  expected_arrival_at?: string | null
  shipping_date?: string | null
  do_expiry_date?: string | null
  free_days?: number | null
  actual_arrival_at: string | null
  discharged_at: string | null

  /**
   * Follow-up Delivery Order fields returned on list/show (`ShipmentResource`).
   * Representative queue uses these for compact display.
   */
  delivery_order_status?: import('./followUp.type').FollowUpDeliveryOrderStatus | null
  delivery_order_number?: string | null
  delivery_order_agent_id?: number | null
  delivery_order_issued_at?: string | null
  delivery_order_expires_at?: string | null
  delivery_order_linked_at?: string | null
  delivery_order_linked_by?: number | null
  delivery_order_notes?: string | null
  container_return_email?: string | null
  /** Date printed on the container-return EIR paper. */
  container_return_date?: string | null

  /** Integer on shipment: 0 unpaid, 1 partial, 2 paid */
  customs_payment_status?: number | null
  /**
   * Backend V5 follow-up contract uses `company` | `client`.
   * Older resources may still return 0 (company/agency) / 1 (client).
   */
  payment_responsibility?: import('./clearanceWorkflow.type').PaymentResponsibility | number | string | null
  payment_responsibility_label?: string | null
  /** Latest Customer Service ETA from Daily Updates when the list/show resource includes it. */
  latest_expected_arrival_at?: string | null
  /** Follow-up ETA from `ShipmentResource` (`follow_up_expected_arrival_at`). */
  follow_up_expected_arrival_at?: string | null

  shipment_status_id?: number | null
  clearance_status_id?: number | null
  vessel_status_id?: number | null

  bayan_number?: string | null
  bayan_status?: BayanStatus | null
  bayan_date?: string | null
  bayan_date_hijri?: string | null

  containers_count?: number
  loaded_containers_count?: number
  containers?: ShipmentContainer[]

  delivery_detail?: {
    id: number
    recipient_name?: string | null
    recipient_phone?: string | null
    location_url?: string | null
    pickup_city_id?: number | null
    pickup_city?: NamedEntity | null
    delivery_city_id?: number | null
    delivery_city?: NamedEntity | null
  } | null

  transport_readiness?: {
    ready?: boolean
    is_ready_for_transport?: boolean
    missing_requirements?: Array<string | { code: string; message?: string }>
  } | null

  /**
   * Derived Follow-up transport picture from GET /shipments/{id}.
   * Built server-side so Customer Service can track progress without Transport module permissions.
   */
  transport_summary?: ShipmentTransportSummary | null

  notes: string | null
  closed_at?: string | null
  created_by?: number | null
  last_updated_by?: number | null
}

/** Nested `transport` on ShipmentResource — clearance-only vs required. */
export interface ShipmentTransportRequirement {
  required: boolean
  status: 'required' | 'not_required' | string
  label?: string | null
}

/** Nested transport tracking on ShipmentResource.transport_summary */
export interface ShipmentTransportSummary {
  sea_container?: boolean
  order?: {
    id: number
    order_number?: string | null
    status?: string | null
    status_label?: string | null
  } | null
  total_trips?: number
  active_trips?: number
  completed_trips?: number
  delivered_trips_count?: number
  latest_trip_status?: string | null
  latest_trip_status_label?: string | null
  latest_trip_client_status_label?: string | null
  latest_status_time?: string | null
  expected_departure_at?: string | null
  port_exited_at?: string | null
  actual_port_exit?: string | null
  departure_delay_minutes?: number | null
  route?: string | null
  trips?: ShipmentTransportSummaryTrip[]
  container_progress?: {
    applicable?: boolean
    containers?: ShipmentTransportSummaryContainer[]
    summary?: {
      total_containers?: number
      unplanned_containers?: number
      planned_containers?: number
      assigned_containers?: number
      moving_containers?: number
      at_yard_containers?: number
      delivered_containers?: number
      completed_containers?: number
      progress_percentage?: number
    }
  } | null
  total_containers?: number
  unplanned_containers?: number
  planned_containers?: number
  assigned_containers?: number
  moving_containers?: number
  at_yard_containers?: number
  delivered_containers?: number
  completed_containers?: number
  progress_percentage?: number
}

export interface ShipmentTransportSummaryTrip {
  id: number
  trip_number: string
  transport_order_id?: number | null
  status?: string | null
  status_label?: string | null
  driver?: { id: number; driver_code?: string | null; name?: string | null; phone?: string | null } | null
  vehicle?: { id: number; vehicle_code?: string | null; plate_number?: string | null } | null
  containers?: Array<{ id: number; container_number?: string | null }>
  actual_start_at?: string | null
  port_exited_at?: string | null
  delivered_at?: string | null
  completed_at?: string | null
  pod_status?: string | null
  updated_at?: string | null
}

export interface ShipmentTransportSummaryContainer {
  shipment_container_id: number
  container_number?: string | null
  container_size?: string | null
  container_type?: string | null
  status: string
  status_label?: string
  trip?: {
    trip_id: number
    trip_number: string
    trip_status?: string | null
    driver?: { id: number; driver_code?: string | null; name?: string | null; phone?: string | null } | null
    vehicle?: { id: number; vehicle_code?: string | null; plate_number?: string | null } | null
    actual_start_at?: string | null
    port_exited_at?: string | null
    delivered_at?: string | null
    pod_status?: string | null
  } | null
}

/**
 * Operation-owned write contract for POST /shipments and PUT /shipments/{id}.
 * Never includes Bayan, stage, assignee, clearance, finance, delivery, transport,
 * or nested response relationships.
 */
export interface CreateShipmentInput {
  transaction_number: string
  client_id: number
  sub_client_id?: number
  operation_type: OperationType
  shipment_mode: ShipmentMode
  cargo_form: CargoForm
  bl_number: string
  secondary_bl_number?: string | null
  transaction_date?: string
  port_of_loading_id?: number
  port_of_entry_id?: number
  terminal_id?: number
  supplier_id?: number
  freight_forwarder_id?: number
  agent_id?: number
  broker_id?: number
  operation_assignee_id?: number
  shipping_line_id?: number
  gross_weight?: number
  net_weight?: number
  packages_count?: number
  containers_count?: number
  volume_cbm?: number
  expected_arrival_date?: string
  shipping_date?: string
}

export type UpdateShipmentInput = Partial<CreateShipmentInput>

/** GET /shipments?representative_status=pending|completed — Representative Work Queue. */
export type RepresentativeStatusFilter = 'pending' | 'completed'

/**
 * GET /shipments query params. Enum filters match Backend `FiltersShipments`.
 * Invalid enum values are ignored server-side.
 */
export interface ShipmentListParams extends PaginationParams {
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
  representative_status?: RepresentativeStatusFilter
  operation_type?: OperationType
  shipment_mode?: ShipmentMode
  current_stage?: ShipmentStage
  cargo_form?: CargoForm
  client_id?: number
  lifecycle_status?: ShipmentLifecycleStatus
}

/** GET /shipments/my bucket filter — Backend scopes by the authenticated token. */
export type MyShipmentBucket = 'active' | 'transport' | 'completed'

/**
 * GET /shipments/my query params. Never includes user_id or current_assignee_id —
 * Backend scopes by the authenticated token.
 */
export interface MyShipmentListParams {
  bucket?: MyShipmentBucket
  search?: string
  current_stage?: ShipmentStage
  shipment_mode?: ShipmentMode
  page?: number
  per_page?: number
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}

/** Extra fields that My Shipments may return alongside the paginated list. */
export interface MyShipmentsListResponse extends PaginatedResponse<Shipment> {
  bucket?: MyShipmentBucket | string
  counts?: Partial<Record<MyShipmentBucket, number>>
}

/** @deprecated Use ShipmentListParams */
export type ShipmentFilterParams = ShipmentListParams

// ── Legacy attachment-name types (out of shipment-core scope; kept for imports) ─

export interface AttachmentName extends BaseEntity {
  name_ar: string
  name_en: string
  is_required: boolean
}

export type CreateAttachmentNameInput = Omit<
  AttachmentName,
  'id' | 'created_at' | 'updated_at'
>
export type UpdateAttachmentNameInput = Partial<CreateAttachmentNameInput>

/**
 * @deprecated Legacy numeric enums — do not use in V5 shipment core.
 * Kept only so out-of-scope consumers compile until they migrate.
 */
export enum TransactionType {
  Import = 0,
  Export = 1,
  Transit = 2,
}

/** @deprecated */
export enum CargoType {
  General = 0,
  Reefer = 1,
  Dangerous = 2,
  FCL = 3,
  LCL = 4,
}

/** @deprecated Use ShipmentContainerStatus string union */
export enum ContainerStatus {
  PendingAssignment = 0,
  Assigned = 1,
  InTransit = 2,
  Delivered = 3,
  Returned = 4,
}

/** @deprecated Alias for transport ContainerSelect compatibility */
export type Container = ShipmentContainer

/** @deprecated */
export type CreateContainerInput = CreateShipmentContainerInput
/** @deprecated */
export type UpdateContainerInput = UpdateShipmentContainerInput

// ── Legacy attachment / status-log shapes (out of Shipment Core scope) ────────

/** @deprecated polymorphic attachments — not part of V5 shipment core */
export interface Attachment extends BaseEntity {
  model_type: string
  model_id: number
  document_type?: string | null
  file_name?: string
  file_path?: string | null
  file_url?: string
  file_size?: number | null
  mime_type?: string | null
}

/** @deprecated */
export interface CreateFileAttachmentInput {
  model_type: string
  model_id: number
  file: File
  document_type?: string
}

/** @deprecated */
export type CreateAttachmentInput = CreateFileAttachmentInput

/** @deprecated */
export interface ShipmentAttachment extends BaseEntity {
  shipment_id: number
  name: string
  attachment_id: number
  attachment_name?: {
    id: number
    name_ar: string
    name_en: string
    is_required: boolean
  }
  file?: {
    id: number
    file_name: string
    file_url: string
    file_size: number
  }
}

/** @deprecated */
export interface CreateShipmentAttachmentInput {
  name: string
  attachment_id: number
}

/** @deprecated */
export type UpdateShipmentAttachmentInput = Partial<CreateShipmentAttachmentInput>

/** @deprecated */
export interface StatusLog extends BaseEntity {
  shipment_id: number
  status_type: string
  status_id: number | null
  status_name?: string | null
  notes: string | null
  created_by: number
  status?: { id: number; name_ar: string; name_en: string; color: string }
  creator?: { id: number; name: string }
}

/** @deprecated */
export interface CreateStatusLogInput {
  status_type: string
  status_id: number
  notes?: string
}

/** @deprecated CustomsPaymentStatus leftover for out-of-scope files */
export enum CustomsPaymentStatus {
  Unpaid = 0,
  Partial = 1,
  Paid = 2,
}
