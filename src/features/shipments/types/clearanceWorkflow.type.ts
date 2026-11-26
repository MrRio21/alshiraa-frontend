import type { BaseEntity } from '@/types/api.type'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import type { ChargeType } from '@/features/charge-types/types/chargeType.type'
import type { City } from '@/features/cities/types/city.type'
import type { BayanStatus, ShipmentStage } from './shipment.type'

export type AssignmentType = 'automatic' | 'manual' | 'temporary' | 'client_default'

export type CustomsPaymentStatus = 'pending' | 'paid'
export type InspectionStatus = 'not_required' | 'pending' | 'inspection' | 'completed'
export type DocumentRequirementStatus = 'missing' | 'uploaded' | 'reviewed' | 'not_required'
export type DeliveryOrderStatus =
  | 'not_started'
  | 'invoice_pending'
  | 'payment_pending'
  | 'paid'
  | 'linking_pending'
  | 'linked'
  | 'expired'
export type ChargePaymentStatus = 'pending' | 'payment_requested' | 'paid' | 'cancelled'
export type PaymentResponsibility = 'client' | 'company'
export type PaymentRequestStatus = 'pending' | 'paid' | 'cancelled'

export interface ShipmentStageLog extends BaseEntity {
  shipment_id: number
  from_stage: ShipmentStage | null
  to_stage: ShipmentStage
  changed_by: number | null
  changed_by_user?: { id: number; name: string } | null
  used_override: boolean
  missing_requirement_codes: string[]
  notes: string | null
}

export interface TransferStageInput {
  to_stage: ShipmentStage
  use_override?: boolean
  notes?: string | null
  /** Optional for transitions that still require manual assignee; omit for Operation → Entry (backend auto-assigns). */
  assignee_id?: number | null
}

/** Operation → Entry: backend selects the least-loaded eligible Entry employee. */
export type OperationToEntryTransferInput = { to_stage: 'entry' }

export interface ShipmentAssignmentLog extends BaseEntity {
  shipment_id: number
  stage: ShipmentStage | null
  from_user_id: number | null
  from_user?: { id: number; name: string } | null
  to_user_id: number
  to_user?: { id: number; name: string } | null
  assignment_type: AssignmentType
  assigned_by: number | null
  assigned_by_user?: { id: number; name: string } | null
  started_at: string | null
  ended_at: string | null
}

export interface AssignShipmentInput {
  user_id: number
  assignment_type: AssignmentType
  notes?: string | null
}

export interface ShipmentClearance extends BaseEntity {
  shipment_id: number
  bayan_number: string | null
  clearance_status_id: number | null
  bayan_status: BayanStatus | null
  bayan_date: string | null
  fasah_status: string | null
  customs_payment_status: CustomsPaymentStatus | null
  inspection_status: InspectionStatus | null
  inspection_notes: string | null
  customs_released_at: string | null
  last_checked_at: string | null
  updated_by: number | null
}

type ShipmentClearanceOptionalPayload = Partial<Pick<
  ShipmentClearance,
  | 'bayan_status'
  | 'bayan_date'
  | 'fasah_status'
  | 'customs_payment_status'
  | 'inspection_status'
  | 'inspection_notes'
  | 'customs_released_at'
  | 'last_checked_at'
>>

type EntryClearanceRequiredPayload = {
  bayan_number: string
  clearance_status_id: number
}

type LegacyClearancePayload = Partial<Pick<
  ShipmentClearance,
  | 'bayan_number'
  | 'clearance_status_id'
  | 'bayan_status'
  | 'bayan_date'
  | 'fasah_status'
  | 'customs_payment_status'
  | 'inspection_status'
  | 'inspection_notes'
  | 'customs_released_at'
  | 'last_checked_at'
>>

export type CreateShipmentClearanceInput =
  | (EntryClearanceRequiredPayload & ShipmentClearanceOptionalPayload)
  | LegacyClearancePayload

export type UpdateShipmentClearanceInput =
  | (EntryClearanceRequiredPayload & ShipmentClearanceOptionalPayload)
  | LegacyClearancePayload

export interface ShipmentStageRequirement extends BaseEntity {
  operation_type: string
  shipment_mode: string
  cargo_form: string
  from_stage: ShipmentStage
  to_stage: ShipmentStage
  requirement_code: string
  requirement_name_ar: string
  requirement_name_en: string | null
  is_active: boolean
}

export interface CreateStageRequirementInput {
  from_stage: ShipmentStage
  to_stage: ShipmentStage
  requirement_code: string
  requirement_name_ar: string
  requirement_name_en?: string | null
}

export type UpdateStageRequirementInput = Partial<
  Pick<
    ShipmentStageRequirement,
    'requirement_name_ar' | 'requirement_name_en' | 'is_active'
  >
>

export interface ShipmentDocumentRequirement extends BaseEntity {
  shipment_id: number
  document_type_id: number
  document_type?: DocumentType | null
  is_required: boolean
  status: DocumentRequirementStatus
  marked_by: number | null
  reviewed_by: number | null
  reviewed_at: string | null
  notes: string | null
}

export interface CreateDocumentRequirementInput {
  document_type_id: number
  is_required?: boolean
  status?: DocumentRequirementStatus
  notes?: string | null
}

export type UpdateDocumentRequirementInput = Partial<
  Pick<ShipmentDocumentRequirement, 'is_required' | 'status' | 'notes'>
>

export interface ShipmentDocument extends BaseEntity {
  shipment_id: number
  /** Set when the file belongs to one container (client POD, Fasah appointment). */
  shipment_container_id?: number | null
  document_type_id: number
  /** Name typed for an extra ("other attachment") file. */
  title?: string | null
  document_type?: DocumentType | null
  file_path: string | null
  file_url: string | null
  original_name: string | null
  mime_type: string | null
  file_size: number | null
  is_client_visible: boolean
  uploaded_by: number | null
}

export interface UploadShipmentDocumentInput {
  document_type_id: number
  file: File
  shipment_container_id?: number | null
  title?: string | null
  is_client_visible?: boolean
  original_name?: string
}

export type UpdateShipmentDocumentInput = Partial<
  Pick<ShipmentDocument, 'is_client_visible'>
>

export interface ShipmentUpdate extends BaseEntity {
  shipment_id: number
  status_id: number
  status?: {
    id: number
    name_ar: string
    name_en?: string | null
    color?: string | null
  } | null
  update_text: string
  internal_note?: string | null
  update_date: string | null
  created_by?: number | null
  created_by_user?: { id: number; name: string } | null
}

export interface CreateShipmentUpdateInput {
  status_id: number
  update_text: string
  internal_note?: string | null
  update_date?: string | null
}

export type UpdateShipmentUpdateInput = Partial<
  Pick<CreateShipmentUpdateInput, 'status_id' | 'update_text' | 'internal_note' | 'update_date'>
>

export interface ShipmentDeliveryDetail extends BaseEntity {
  shipment_id: number
  pickup_city_id: number | null
  pickup_city?: City | null
  delivery_city_id: number | null
  delivery_city?: City | null
  recipient_name: string | null
  recipient_phone: string
  location_url: string | null
  requested_delivery_at: string | null
  delivery_notes: string | null
  updated_by: number | null
}

export interface CreateDeliveryDetailInput {
  /** Optional when Backend accepts location_url as the location source. */
  delivery_city_id?: number | null
  recipient_phone: string
  pickup_city_id?: number | null
  recipient_name?: string | null
  location_url?: string | null
  requested_delivery_at?: string | null
  delivery_notes?: string | null
}

export type UpdateDeliveryDetailInput = Partial<CreateDeliveryDetailInput>

export interface ShipmentDeliveryOrder extends BaseEntity {
  shipment_id: number
  delivery_order_number: string | null
  agent_id: number | null
  agent?: { id: number; name_ar?: string; name?: string } | null
  status: DeliveryOrderStatus
  issued_at: string | null
  expires_at: string | null
  linked_at: string | null
  linked_by: number | null
  notes: string | null
  container_return_email?: string | null
  container_return_date?: string | null
}

export interface CreateDeliveryOrderInput {
  delivery_order_number?: string | null
  agent_id?: number | null
  status?: DeliveryOrderStatus
  issued_at?: string | null
  expires_at?: string | null
  notes?: string | null
  container_return_email?: string | null
  container_return_date?: string | null
}

export type UpdateDeliveryOrderInput = Partial<CreateDeliveryOrderInput>

export interface ShipmentCharge extends BaseEntity {
  shipment_id: number
  charge_type_id: number
  charge_type?: ChargeType | null
  invoice_number: string | null
  issuer_name: string | null
  amount: number | string | null
  currency_code: string | null
  payment_responsibility: PaymentResponsibility
  payment_status: ChargePaymentStatus
  issued_at: string | null
  due_at: string | null
  paid_at: string | null
  paid_by: number | null
  is_rebillable: boolean | null
  notes: string | null
  created_by: number | null
  created_by_user?: { id: number; name: string } | null
  source_department_id?: number | null
  source_department?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
  invoice_type_id?: number | null
  invoice_type?: ChargeType | {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
  uploaded_by?: number | { id: number; name: string } | null
  payment_request?: {
    id: number
    status?: string | null
    requested_at?: string | null
    paid_at?: string | null
  } | null
  invoice_url?: string | null
  invoice_file_url?: string | null
  has_invoice?: boolean
  has_receipt?: boolean
  invoice?: {
    original_name?: string | null
    mime_type?: string | null
    file_size?: number | null
    download_url?: string | null
  } | null
  receipt?: {
    original_name?: string | null
    mime_type?: string | null
    file_size?: number | null
    download_url?: string | null
  } | null
}

export interface CreateShipmentChargeInput {
  charge_type_id: number
  /** Omit when Backend derives responsibility from the shipment. */
  payment_responsibility?: PaymentResponsibility
  amount?: number | null
  invoice_number?: string | null
  issuer_name?: string | null
  currency_code?: string | null
  issued_at?: string | null
  due_at?: string | null
  is_rebillable?: boolean | null
  notes?: string | null
}

export type UpdateShipmentChargeInput = Partial<
  CreateShipmentChargeInput & { payment_status: ChargePaymentStatus }
>

export type PaidFrom = 'bank' | 'cash'

export interface PaymentRequest extends BaseEntity {
  shipment_charge_id: number
  shipment_id?: number | null
  shipment_charge?: ShipmentCharge | null
  charge_type_id?: number | null
  charge_type?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
  requested_by: number | null
  requested_by_user?: { id: number; name: string } | null
  assigned_accountant_id: number | null
  assigned_accountant?: { id: number; name: string } | null
  status: PaymentRequestStatus
  requested_at: string | null
  paid_at: string | null
  paid_by: number | null
  notes: string | null
  transaction_number?: string | null
  bl_number?: string | null
  secondary_bl_number?: string | null
  client_id?: number | null
  client?: {
    id: number
    code?: string | null
    name?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
  shipment?: {
    id: number
    transaction_number?: string | null
    client_id?: number | null
    bl_number?: string | null
    secondary_bl_number?: string | null
    current_stage?: string | null
    transport_required?: boolean | null
    transport?: {
      required?: boolean
      status?: string | null
      label?: string | null
    } | null
  } | null
  source_department_id?: number | null
  source_department?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
  uploaded_by?: number | { id: number; name: string } | null
  uploaded_by_user?: { id: number; name: string } | null
  invoice_type?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
}

export interface MarkPaymentRequestPaidInput {
  status: 'paid'
  /** Paid amount — required by finance backend when marking paid. */
  amount: number
  /** Posting cash/bank child account id (under 1110 or 1120). */
  account_id: number
  notes?: string | null
  receipt?: File | null
}

export interface CreatePaymentRequestInput {
  shipment_charge_id: number
  assigned_accountant_id?: number | null
  notes?: string | null
}

export type UpdatePaymentRequestInput = Partial<
  Pick<PaymentRequest, 'status' | 'assigned_accountant_id' | 'notes'>
> & {
  amount?: number
  account_id?: number
}

export interface TransportReadinessRequirement {
  code: string
  message: string
}

export interface TransportReadiness {
  ready: boolean
  is_ready_for_transport?: boolean
  missing_requirements: Array<string | TransportReadinessRequirement>
  met_requirements?: TransportReadinessRequirement[]
  details: {
    category: string
    stage_follow_up?: boolean
    clearance_ready_for_clearance?: boolean
    company_charges_paid?: boolean
    required_charge_codes?: string[]
    recipient_phone?: boolean
    delivery_location?: boolean
    delivery_order_linked?: boolean
    cutting_completed?: boolean
    bayan_final?: boolean
    customs_fees_paid?: boolean
    operational_fees_paid?: boolean
    receiver_and_location_completed?: boolean
    required_documents_completed?: boolean
    [key: string]: unknown
  }
}

export interface ShipmentClosureCheck extends BaseEntity {
  shipment_id: number
  transport_completed: boolean
  pod_received: boolean
  transport_expenses_completed: boolean
  payment_requests_completed: boolean
  operational_documents_completed: boolean
  containers_completed: boolean
  yard_completed: boolean
  is_ready_to_close: boolean
  transport_required?: boolean | null
  transport_flags_applicable?: boolean | null
  evaluated_at: string | null
  evaluated_by: number | null
  notes: string | null
}

export type UpdateClosureCheckInput = Partial<
  Pick<
    ShipmentClosureCheck,
    | 'transport_completed'
    | 'pod_received'
    | 'transport_expenses_completed'
    | 'payment_requests_completed'
    | 'operational_documents_completed'
    | 'containers_completed'
    | 'yard_completed'
    | 'notes'
  >
>
