import type { BaseEntity } from '@/types/api.type'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import type { ChargeType } from '@/features/charge-types/types/chargeType.type'
import type { City } from '@/features/cities/types/city.type'
import type { ShipmentStage } from './shipment.type'

export type ChargePaymentStatus = 'pending' | 'payment_requested' | 'paid' | 'cancelled'
export type PaymentResponsibility = 'client' | 'company'
export type PaymentRequestStatus = 'pending' | 'paid' | 'cancelled'

export interface TransferStageInput {
  to_stage: ShipmentStage
  use_override?: boolean
  notes?: string | null
}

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

export type UpdatePaymentRequestInput = Partial<
  Pick<PaymentRequest, 'status' | 'assigned_accountant_id' | 'notes'>
> & {
  amount?: number
  account_id?: number
}
