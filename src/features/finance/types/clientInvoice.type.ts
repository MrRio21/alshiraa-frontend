import type { BaseEntity, PaginationParams } from '@/types/api.type'

export type ClientInvoiceSource = 'clearance' | 'transport' | 'yard' | 'combined'
export type ClientInvoiceStatus = 'issued' | 'partially_paid' | 'paid' | 'cancelled'

export interface ClientInvoiceClientSummary {
  id: number
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
  tax_number?: string | null
  invoice_type?: number | string | null
}

export interface ClientInvoiceLine {
  id: number
  line_type?: 'service' | 'reimbursement' | string | null
  shipment_charge_id?: number | null
  charge_type_id?: number | null
  name_ar?: string | null
  name_en?: string | null
  amount?: string | number | null
  is_taxable?: boolean | null
  tax_rate?: string | number | null
  tax_amount?: string | number | null
}

export interface ClientInvoicePayment {
  id: number
  amount?: string | number | null
  paid_at?: string | null
  notes?: string | null
  account?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
  created_by?: number | null
  created_by_user?: { id: number; name: string } | null
  print_url?: string | null
}

export interface ClientInvoice extends BaseEntity {
  invoice_number: string
  client_id?: number | null
  client?: ClientInvoiceClientSummary | null
  shipment_id?: number | null
  broker_id?: number | null
  broker?: {
    id: number
    name_ar?: string | null
    name_en?: string | null
    percentage?: number | string | null
    account_id?: number | null
  } | null
  broker_commission_percentage?: string | number | null
  broker_commission_amount?: string | number | null
  broker_commission_paid_amount?: string | number | null
  broker_commission_remaining_amount?: string | number | null
  broker_commission_payments?: ClientInvoicePayment[] | null
  transaction_number?: string | null
  shipment?: {
    id: number
    transaction_number?: string | null
    client_id?: number | null
    bl_number?: string | null
    sub_client_id?: number | null
    sub_client?: {
      id: number
      name_ar?: string | null
      name_en?: string | null
    } | null
  } | null
  source?: ClientInvoiceSource | string | null
  transport_order_id?: number | null
  transport_trip_id?: number | null
  yard_exit_id?: number | null
  status?: ClientInvoiceStatus | string | null
  invoice_type?: number | string | null
  invoice_type_label?: string | null
  client_tax_number?: string | null
  issue_date?: string | null
  due_date?: string | null
  subtotal_service?: string | number | null
  subtotal_reimbursement?: string | number | null
  subtotal?: string | number | null
  tax_rate?: string | number | null
  tax_amount?: string | number | null
  total?: string | number | null
  advance_applied_amount?: string | number | null
  paid_amount?: string | number | null
  remaining_amount?: string | number | null
  currency_code?: string | null
  notes?: string | null
  is_exported?: boolean | null
  exported_at?: string | null
  exported_by?: number | null
  exported_by_user?: { id: number; name: string } | null
  lines?: ClientInvoiceLine[] | null
  payments?: ClientInvoicePayment[] | null
  latest_receipt?: {
    payment_id: number
    amount?: string | number | null
    paid_at?: string | null
    print_url?: string | null
  } | null
  print_url?: string | null
  preview_url?: string | null
}

export interface ClientInvoiceListParams extends PaginationParams {
  client_id?: number
  shipment_id?: number
  source?: ClientInvoiceSource | string
  transport_order_id?: number
  yard_exit_id?: number
  status?: ClientInvoiceStatus | string
  transaction_number?: string
  exported?: boolean
}

/** GET /client-invoices/clearance/unexported */
export interface UnexportedClearanceInvoiceParams extends PaginationParams {
  transaction_number?: string
  client_id?: number
  shipment_id?: number
  status?: ClientInvoiceStatus | string
}

/** GET /client-invoices/clearance/ready-to-issue */
export interface ClearanceReadyToIssueParams extends PaginationParams {
  transaction_number?: string
  client_id?: number
  shipment_id?: number
}

export interface ClearanceReadyToIssueLine {
  line_type?: string | null
  shipment_charge_id?: number | null
  charge_type_id?: number | null
  name_ar?: string | null
  name_en?: string | null
  amount?: string | number | null
  is_taxable?: boolean | null
  tax_rate?: string | number | null
  tax_amount?: string | number | null
}

export interface ClearanceReadyToIssueItem {
  shipment_id: number
  transaction_number?: string | null
  client_id?: number | null
  client?: ClientInvoiceClientSummary | null
  invoice_type?: number | string | null
  invoice_type_label?: string | null
  tax_rate?: string | number | null
  pricing?: {
    clearance_charge_amount?: string | null
    contract_snapshot_amount?: string | null
    contract_live_amount?: string | null
    manual_amount?: string | null
    resolved_service_amount?: string | null
    resolved_source?: 'charge' | 'contract_snapshot' | 'contract_live' | 'manual' | 'none' | string
  } | null
  subtotal_service?: string | number | null
  subtotal_reimbursement?: string | number | null
  subtotal?: string | number | null
  tax_amount?: string | number | null
  total?: string | number | null
  currency_code?: string | null
  can_issue?: boolean
  has_clearance_invoice?: boolean
  needs_clearance_service_amount?: boolean
  service_lines?: ClearanceReadyToIssueLine[]
  reimbursement_lines?: ClearanceReadyToIssueLine[]
  lines?: ClearanceReadyToIssueLine[]
  issue_url?: string | null
}

/** Optional fields on issue invoice. Amounts are never sent — backend snapshots lines. */
export interface IssueClientInvoicePayload {
  issue_date?: string
  due_date?: string
  apply_advances?: boolean
  tax_rate?: number
  notes?: string
  /** When client has no contract clearance price. */
  clearance_service_amount?: number
}

/** POST /shipments/{id}/invoices/combined — one invoice for clearance/transport/yard. */
export interface IssueCombinedClientInvoicePayload extends IssueClientInvoicePayload {
  include_clearance?: boolean
  include_transport?: boolean
  include_yard?: boolean
  transport_order_id?: number
  yard_exit_id?: number
  transport_service_amount?: number
  customer_price?: number
  trip_fees?: Array<{ trip_id: number; amount: number }>
}

/** @deprecated Use IssueClientInvoicePayload */
export type IssueTransportInvoicePayload = IssueClientInvoicePayload

export interface BrokerCommissionListParams extends PaginationParams {
  broker_id?: number
  transaction_number?: string
  status?: 'outstanding' | 'paid' | 'all'
}

export interface PayBrokerCommissionPayload {
  amount?: number
  account_id: number
  paid_at?: string
  notes?: string
}

export interface CollectClientInvoicePayload {
  amount?: number
  /** Cash/bank posting child account id. */
  account_id: number
  paid_at?: string
  notes?: string
  /** When true (API default), response is the collection receipt PDF. */
  print?: boolean
  download?: boolean
}

/** Result of POST /client-invoices/{id}/collect */
export type CollectClientInvoiceResult =
  | { kind: 'receipt'; receipt: Blob }
  | { kind: 'invoice'; invoice: ClientInvoice }

/** Board bucket filter for GET /client-invoices/by-shipment?status= */
export type ShipmentInvoiceBoardStatusFilter =
  | ClientInvoiceStatus
  | 'ready_to_issue'
  | 'not_ready_to_issue'

export interface ShipmentInvoiceBoardParams extends PaginationParams {
  client_id?: number
  shipment_id?: number
  transaction_number?: string
  status?: ShipmentInvoiceBoardStatusFilter | string
}

export interface ShipmentInvoiceBoardReason {
  code: string
  message: string
}

export interface ShipmentInvoiceBoardOpportunity {
  source: ClientInvoiceSource | string
  can_issue?: boolean
  total?: string | number | null
  subtotal_service?: string | number | null
  subtotal_reimbursement?: string | number | null
  needs_clearance_service_amount?: boolean
  contract_minimum_amount?: string | number | null
  clearance_default_amount?: string | number | null
  transport_contract_minimum?: string | number | null
  transport_default_amount?: string | number | null
  transport_order_id?: number | null
  order_number?: string | null
  yard_exit_id?: number | null
  issue_url?: string | null
  reasons?: ShipmentInvoiceBoardReason[]
  transport_orders_ready?: number | null
  yard_exits_count?: number | null
  extra_services_count?: number | null
}

export interface ShipmentInvoiceBoardInvoices {
  issued: ClientInvoice[]
  partially_paid: ClientInvoice[]
  paid: ClientInvoice[]
  cancelled: ClientInvoice[]
}

/** One row from GET /client-invoices/by-shipment */
export interface ShipmentInvoiceBoardCard {
  shipment_id: number
  transaction_number?: string | null
  current_stage?: string | null
  client?: ClientInvoiceClientSummary | null
  ready_to_issue: ShipmentInvoiceBoardOpportunity[]
  not_ready_to_issue: ShipmentInvoiceBoardOpportunity[]
  invoices: ShipmentInvoiceBoardInvoices
}
