import type { PaginationParams } from '@/types/api.type'

interface NamedRef {
  id: number
  name_ar: string | null
  name_en: string | null
}

export type ClientInvoiceStatus = 'issued' | 'cancelled'
/** reduction = «إشعار تخفيض» (credit note), addition = «إشعار إضافة» (debit note). */
export type ClientInvoiceNoteType = 'reduction' | 'addition'

export interface ClientInvoiceNote {
  id: number
  number: string
  type: ClientInvoiceNoteType
  type_label: string
  formal_label: string
  note_date: string
  reason: string
  tax_rate: string
  subtotal: string
  tax_amount: string
  total: string
  automatic: boolean
  /** The lines it re-priced (empty on notes from before line pricing). */
  lines: InvoiceNoteLine[]
  created_by: string | null
  created_at: string | null
}

/** One line a note re-priced. Prices are null without prices.view (purchases). */
export interface InvoiceNoteLine {
  line_id: number
  description: string | null
  quantity: string
  old_unit_price: string | null
  new_unit_price: string | null
  amount: string | null
}

export interface ClientInvoiceLine {
  id: number
  type: 'trip' | 'service' | 'yard_storage' | 'yard_service' | 'yard_extra'
  description: string
  quantity: string
  base_price: string
  unit_price: string
  total: string
  /** After the notes on it (what a new note starts from). */
  current_unit_price: string | null
  current_total: string | null
  trip: { id: number; trip_number: string; completed_at: string | null } | null
  shipment_service_item_id: number | null
  driver: NamedRef | null
  driver_allowance: string
}

/** One shipment's invoice. Never edited after issue: notes change it. */
/** Totals of the issued invoices the list filters match. */
export interface ClientInvoiceSummary {
  issued_count: number
  balance_total: string
  collected: string
  remaining: string
}

export interface ClientInvoice {
  id: number
  number: string
  status: ClientInvoiceStatus
  invoice_date: string
  due_date: string | null
  /** Due on the invoice date. */
  is_cash: boolean
  /** A yard's invoice, on its page: a container on it already left. */
  container_left?: boolean
  client: (NamedRef & { code: string | null }) | null
  shipment: { id: number; transaction_number: string } | null
  /** Yard invoices only. */
  yard?: { id: number; name_ar: string; name_en: string | null } | null
  /** An opening balance: managed from the opening balances page only. */
  is_opening?: boolean
  /** Its own number from before the system (opening invoices). */
  reference?: string | null
  tax_rate: string
  subtotal: string
  tax_amount: string
  total: string
  /** The total after the notes (with VAT). */
  balance_total: string
  balance_subtotal: string | null
  /** Null without the collections (never on these endpoints). */
  collected_amount: string | null
  remaining_amount: string | null
  payment_status: 'unpaid' | 'partial' | 'paid' | null
  receipts?: { id: number; number: string; receipt_date: string; source: 'cash' | 'deposits'; cash_account: string | null; amount: string }[]
  notes: string | null
  lines?: ClientInvoiceLine[]
  invoice_notes?: ClientInvoiceNote[]
  created_by?: string | null
  cancelled_at: string | null
  created_at: string | null
}

export interface ClientInvoiceListParams extends PaginationParams {
  search?: string
  client_id?: number
  status?: ClientInvoiceStatus
}

/** A shipment of any client with completed trips or services not yet invoiced. */
export interface ReadyToInvoiceShipment {
  id: number
  transaction_number: string
  bl_number: string | null
  client: { id: number; code: string | null; name_ar: string; name_en: string | null } | null
  billable_trips: number
  billable_services: number
  last_completed_at: string | null
}

export interface ReadyToInvoiceParams {
  page?: number
  per_page?: number
  search?: string
}

export interface ShipmentToInvoice {
  id: number
  transaction_number: string
  billable_trips: number
  billable_services: number
}

export interface BillableClientTrip {
  id: number
  trip_number: string
  leg_type: string | null
  completed_at: string | null
  from: string | null
  to: string | null
  containers: string[]
  driver: { id: number; name_ar: string | null } | null
  /** The price stored on the trip when it was planned. */
  client_price: string
  /** Today's client-contract price of the route (null when no longer priced). */
  current_contract_price: string | null
  price_changed: boolean
}

export interface BillableClientService {
  id: number
  service: (NamedRef & { code: string | null }) | null
  quantity: string
  unit_label: string | null
  price: string
  total: string
  notes: string | null
  transport_trip_id: number | null
}

export interface BillableClientItems {
  shipment: { id: number; transaction_number: string; client: NamedRef | null }
  /** Default terms: the contract's days, else the client's credit days; none = cash. */
  payment_terms: { days: number | null; source: 'contract' | 'client' | 'cash' }
  /** The client's deposit balance; the form offers to collect the invoice from it. */
  deposit_balance: string
  trips: BillableClientTrip[]
  services: BillableClientService[]
}

export interface ClientInvoiceLineInput {
  type: 'trip' | 'service'
  transport_trip_id?: number
  shipment_service_item_id?: number
  use_current_price?: boolean
  unit_price?: number | null
}

export interface ClientInvoiceInput {
  client_id: number
  shipment_id: number
  invoice_date: string
  due_date: string
  notes: string | null
  /** Collect the invoice from the deposit balance on issue (as much as it covers). */
  apply_deposits?: boolean
  lines: ClientInvoiceLineInput[]
}

export interface ClientInvoiceNoteInput {
  type: ClientInvoiceNoteType
  note_date: string
  reason: string
  /** Only the lines to change, each with its new unit price. */
  lines: { line_id: number; unit_price: string }[]
}
