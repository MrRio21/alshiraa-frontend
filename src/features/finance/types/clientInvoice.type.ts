import type { BaseEntity, PaginationParams } from '@/types/api.type'

export type ClientInvoiceSource = 'clearance' | 'transport' | 'yard'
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

export interface ClientInvoice extends BaseEntity {
  invoice_number: string
  client_id?: number | null
  client?: ClientInvoiceClientSummary | null
  shipment_id?: number | null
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
  lines?: ClientInvoiceLine[] | null
}

export interface ClientInvoiceListParams extends PaginationParams {
  client_id?: number
  shipment_id?: number
  source?: ClientInvoiceSource | string
  transport_order_id?: number
  yard_exit_id?: number
  status?: ClientInvoiceStatus | string
}

/** Optional fields on issue invoice. Amounts are never sent — backend snapshots lines. */
export interface IssueClientInvoicePayload {
  issue_date?: string
  due_date?: string
  apply_advances?: boolean
  tax_rate?: number
  notes?: string
}

/** @deprecated Use IssueClientInvoicePayload */
export type IssueTransportInvoicePayload = IssueClientInvoicePayload

export interface CollectClientInvoicePayload {
  amount?: number
  received_in: 'cash' | 'bank'
  paid_at?: string
  notes?: string
}
