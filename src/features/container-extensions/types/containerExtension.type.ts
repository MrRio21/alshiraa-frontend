export type ContainerExtensionRequestStatus = 'new' | 'requested' | 'confirmed' | 'resolved'

export type ContainerExtensionItemStatus = 'pending' | 'confirmed' | 'returned'

export type ChargePaymentStatus = 'pending' | 'payment_requested' | 'paid' | 'cancelled'

export type PaymentResponsibility = 'company' | 'client'

export type PaymentRequestStatus = 'pending' | 'paid' | 'cancelled'

export interface NamedParty {
  id: number
  name?: string | null
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
}

export interface ContainerExtensionFileSummary {
  original_name?: string | null
  mime_type?: string | null
  file_size?: number | null
  download_url: string
}

export interface ContainerExtensionWorkspaceCounts {
  shipments: number
  overdue_containers: number
  due_within_3_days_containers: number
  new_requests: number
  requested_awaiting_confirmation: number
  pending_extension_payments: number
}

export interface ContainerExtensionTransportSummary {
  required?: boolean
  status?: string | null
  label?: string | null
  work_item_status?: string | null
  latest_order_status?: string | null
}

export interface ContainerExtensionWorkspaceShipment {
  id: number
  transaction_number?: string | null
  bl_number?: string | null
  secondary_bl_number?: string | null
  client?: NamedParty | null
  assigned_representative_id?: number | null
  assigned_representative?: NamedParty | null
  container_count: number
  nearest_return_deadline?: string | null
  due_within_3_days_count: number
  overdue_containers_count: number
  new_extension_requests_count: number
  requested_extension_requests_count: number
  pending_extension_payment_count: number
  current_stage?: string | null
  lifecycle_status?: string | null
  transport?: ContainerExtensionTransportSummary | null
  containers?: ContainerExtensionContainer[]
}

export interface ContainerExtensionWorkspacePagination {
  total: number
  per_page: number
  current_page: number
  last_page: number
  from?: number | null
  to?: number | null
}

export interface ContainerExtensionWorkspaceResponse {
  urgent: {
    counts: ContainerExtensionWorkspaceCounts
    shipments: ContainerExtensionWorkspaceShipment[]
  }
  shipments: {
    items: ContainerExtensionWorkspaceShipment[]
    pagination: ContainerExtensionWorkspacePagination
  }
}

export interface ContainerExtensionWorkspaceParams {
  page?: number
  per_page?: number
  search?: string
  transaction_number?: string
  bl_number?: string
  container_number?: string
  urgent_only?: boolean | 1 | 0 | '1' | '0'
  extension_request_status?: ContainerExtensionRequestStatus | ''
}

export interface EmptyReturnConfirmationSummary {
  id: number
  returned_on?: string | null
  notes?: string | null
  confirmed_by?: NamedParty | null
  file?: ContainerExtensionFileSummary | null
  created_at?: string | null
}

export interface ContainerLatestConfirmedExtension {
  request_id: number
  confirmation_id?: number | null
  confirmed_until?: string | null
  confirmed_at?: string | null
  confirmed_by?: NamedParty | null
}

export interface ContainerActiveExtensionRequest {
  id: number
  status?: ContainerExtensionRequestStatus | string | null
  requested_until?: string | null
}

export interface ContainerExtensionContainer {
  id: number
  container_number?: string | null
  return_due_date?: string | null
  /** Legacy DATETIME stored as UTC midnight of the intended calendar date. Prefer return_due_date. */
  return_due_at?: string | null
  current_status?: string | null
  empty_returned: boolean
  empty_returned_on?: string | null
  empty_returned_by?: NamedParty | null
  return_confirmation?: EmptyReturnConfirmationSummary | null
  has_unresolved_extension_request: boolean
  unresolved_extension_request?: ContainerActiveExtensionRequest | null
  active_extension_request?: ContainerActiveExtensionRequest | null
  latest_confirmed_extension?: ContainerLatestConfirmedExtension | null
}

export interface ContainerExtensionRequestItem {
  id: number
  shipment_container_id: number
  container_number?: string | null
  item_status?: ContainerExtensionItemStatus | string | null
  item_status_label?: string | null
  confirmed_until?: string | null
  confirmed_at?: string | null
  confirmed_by?: NamedParty | null
  confirmation_id?: number | null
  empty_return_confirmation_id?: number | null
  return_due_date?: string | null
  return_due_at?: string | null
}

export interface ContainerExtensionConfirmation {
  id: number
  confirmed_until?: string | null
  confirmed_by?: NamedParty | null
  file?: ContainerExtensionFileSummary | null
  created_at?: string | null
}

export interface ContainerExtensionInvoice {
  id: number
  charge_type?: string | null
  original_name?: string | null
  invoice_number?: string | null
  issuer_name?: string | null
  amount?: string | number | null
  payment_responsibility?: PaymentResponsibility | string | null
  payment_status?: ChargePaymentStatus | string | null
  payment_request?: {
    id: number
    status?: PaymentRequestStatus | string | null
  } | null
  uploaded_by?: NamedParty | null
  created_at?: string | null
  uploaded_at?: string | null
  download_url?: string | null
}

export interface ContainerExtensionRequest {
  id: number
  shipment_id: number
  status?: ContainerExtensionRequestStatus | string | null
  status_label?: string | null
  requested_until?: string | null
  notes?: string | null
  created_by?: NamedParty | null
  requested_by?: NamedParty | null
  requested_at?: string | null
  confirmed_by?: NamedParty | null
  confirmed_at?: string | null
  containers?: ContainerExtensionRequestItem[]
  confirmations?: ContainerExtensionConfirmation[]
  invoices?: ContainerExtensionInvoice[]
  created_at?: string | null
  updated_at?: string | null
}

export interface ContainerExtensionShipmentSummary {
  id: number
  transaction_number?: string | null
  bl_number?: string | null
  secondary_bl_number?: string | null
  current_stage?: string | null
  lifecycle_status?: string | null
  client?: NamedParty | null
  assigned_representative?: NamedParty | null
  client_follow_up_user?: NamedParty | null
  transport?: ContainerExtensionTransportSummary | null
}

export interface ContainerExtensionShipmentDetails {
  shipment: ContainerExtensionShipmentSummary
  containers: ContainerExtensionContainer[]
  extension_requests: ContainerExtensionRequest[]
}

export interface CreateExtensionRequestPayload {
  container_ids: number[]
  requested_until: string
  notes?: string | null
}

export interface ConfirmExtensionPayload {
  confirmed_until: string
  container_ids: number[]
  confirmation_file: File
}

export interface UploadExtensionInvoicePayload {
  invoice_file: File
  invoice_number?: string
  issuer_name?: string
  amount?: string
  notes?: string
}

export interface ConfirmEmptyReturnPayload {
  returned_on: string
  confirmation_file?: File | null
  notes?: string | null
}

export interface EmptyReturnConfirmation {
  id: number
  shipment_container_id: number
  returned_on?: string | null
  notes?: string | null
  confirmed_by?: NamedParty | null
  file?: ContainerExtensionFileSummary | null
  container?: {
    id: number
    container_number?: string | null
    return_due_date?: string | null
    return_due_at?: string | null
    empty_returned: boolean
    empty_returned_on?: string | null
    empty_returned_by?: NamedParty | null
  } | null
  created_at?: string | null
}
