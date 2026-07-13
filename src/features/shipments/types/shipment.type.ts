import type { BaseEntity } from '@/types/api.type'
import type { ShipmentType, ShipmentWorkflowStatus } from '@/features/master-data/types'
import type { ClientBranch } from '@/features/client-branches/types/clientBranch.type'

// ── Integer Enums ─────────────────────────────────────────────────────────────

export enum TransactionType {
  Import = 0,
  Export = 1,
  Transit = 2,
}

export enum CargoType {
  General = 0,
  Reefer = 1,
  Dangerous = 2,
  FCL = 3,
  LCL = 4,
}

export enum CustomsPaymentStatus {
  Unpaid = 0,
  Partial = 1,
  Paid = 2,
}

export enum ContainerStatus {
  PendingAssignment = 0,
  Assigned = 1,
  InTransit = 2,
  Delivered = 3,
  Returned = 4,
}

// Re-export from master-data to keep enums in one place
export {
  InvoiceType,
  PaymentResponsibility,
  EntityStatus,
  ShipmentType,
  ShipmentWorkflowStatus,
} from '@/features/master-data/types'

// ── Shipment ──────────────────────────────────────────────────────────────────

export interface Shipment extends BaseEntity {
  shipment_number?: string | null
  transaction_number?: string | null
  transaction_date?: string | null
  client_id: number
  sub_client_id?: number | null
  agent_id: number | null
  freight_forwarder_id: number | null
  transaction_type: TransactionType
  shipment_type?: ShipmentType | null
  /** Workflow status enum — API field name: `status` */
  status?: ShipmentWorkflowStatus | null
  status_label?: string | null
  /** @deprecated Use `status`. Kept for filters; API may return lookup object when relation loaded. */
  shipment_status?:
    | ShipmentWorkflowStatus
    | { id: number; name_ar: string; name_en: string; color?: string }
    | null
  cargo_type: CargoType
  shipping_line_id: number | null
  vessel_name: string | null
  voyage_number: string | null
  port_of_loading_id: number | null
  port_of_discharge_id: number | null
  port_of_entry_id?: number | null
  terminal_id: number | null
  estimated_arrival: string | null
  expected_arrival_date?: string | null
  actual_arrival: string | null
  bl_number: string | null
  bl_date: string | null
  bayan_number?: string | null
  bayan_date_gregorian?: string | null
  bayan_date_hijri?: string | null
  transaction_date_hijri?: string | null
  shipping_date?: string | null
  do_expiry_date?: string | null
  gross_weight?: number | null
  volume_cbm?: number | null
  containers_count?: number | null
  package_count?: number | null
  free_days?: number | null
  supplier_id?: number | null
  shipment_status_id?: number | null
  clearance_status_id?: number | null
  vessel_status_id?: number | null
  assigned_to?: number | null
  invoice_type: number
  /** Read-only from API — copied from client.default_payment_responsibility */
  payment_responsibility?: number
  payment_responsibility_label?: string
  customs_payment_status: CustomsPaymentStatus
  notes: string | null
  /** Eager-loaded relations — present in detail/list responses */
  client?: { id: number; name_ar: string; name_en: string; client_code: string }
  sub_client?: Pick<ClientBranch, 'id' | 'name_ar' | 'name_en'> | null
  supplier?: { id: number; name_ar: string; name_en: string }
  agent?: { id: number; name_ar: string; name_en: string }
  freight_forwarder?: { id: number; name_ar: string; name_en: string }
  clearance_status?: { id: number; name_ar: string; name_en: string; color: string }
  vessel_status?: { id: number; name_ar: string; name_en: string; color: string }
  assigned_user?: { id: number; name: string }
  port_of_loading?: { id: number; name_ar: string; name_en: string; code: string }
  port_of_discharge?: { id: number; name_ar: string; name_en: string; code: string }
  port_of_entry?: { id: number; name_ar: string; name_en: string; code: string }
  terminal?: { id: number; name_ar: string; name_en: string }
  shipping_line?: { id: number; name_ar: string; name_en: string }
  current_status?: { id: number; name_ar: string; name_en: string; color: string }
}

// ── Container ─────────────────────────────────────────────────────────────────

export interface Container extends BaseEntity {
  shipment_id: number
  container_number: string
  goods_type: string | null
  weight_kg: number | null
  quantity: number | null
  from_city: string | null
  to_city: string | null
  temperature: number | null
  status: ContainerStatus
  vehicle_info: string | null
  driver_id: number | null
}

export interface CreateContainerInput {
  container_number: string
  goods_type?: string
  weight_kg?: number
  quantity?: number
  from_city?: string
  to_city?: string
  temperature?: number | null
  status?: ContainerStatus
  vehicle_info?: string
  driver_id?: number
}

export type UpdateContainerInput = Partial<CreateContainerInput>

// ── Status Log ────────────────────────────────────────────────────────────────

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

export interface CreateStatusLogInput {
  status_type: string
  status_id: number
  notes?: string
}

// ── Attachment ────────────────────────────────────────────────────────────────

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

/** Polymorphic file upload — POST /attachments */
export interface CreateFileAttachmentInput {
  model_type: string
  model_id: number
  file: File
  document_type?: string
}

/** @deprecated Use CreateFileAttachmentInput */
export type CreateAttachmentInput = CreateFileAttachmentInput

// ── Attachment Names (catalog) ──────────────────────────────────────────────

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

// ── Shipment Attachments (catalog link + optional file) ───────────────────────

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

export interface CreateShipmentAttachmentInput {
  name: string
  attachment_id: number
}

export type UpdateShipmentAttachmentInput = Partial<CreateShipmentAttachmentInput>

// ── Shipment list filter params ───────────────────────────────────────────────

export interface ShipmentFilterParams {
  search?: string
  page?: number
  per_page?: number
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
  transaction_type?: TransactionType
  shipment_type?: ShipmentType
  shipment_status?: ShipmentWorkflowStatus
  cargo_type?: CargoType
  customs_payment_status?: CustomsPaymentStatus
  client_id?: number
  shipment_status_id?: number
  port_of_loading_id?: number
  port_of_discharge_id?: number
  terminal_id?: number
  shipping_line_id?: number
}
