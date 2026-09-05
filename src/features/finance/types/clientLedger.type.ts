import type { PaginatedResponse, PaginationParams } from '@/types/api.type'

export interface ClientLedgerEntry {
  id: number
  client_id: number
  shipment_id?: number | null
  entry_date?: string | null
  entry_type?: string | null
  debit?: string | number | null
  credit?: string | number | null
  description?: string | null
  reference_type?: string | null
  reference_id?: number | null
  journal_entry_id?: number | null
}

export interface ClientLedgerListParams extends PaginationParams {
  shipment_id?: number
  from_date?: string
  to_date?: string
}

export interface ClientLedgerListResult extends PaginatedResponse<ClientLedgerEntry> {
  from_date?: string | null
  to_date?: string | null
}

export interface ClientFinanceSummary {
  client_id: number
  advance_balance?: string | number | null
  open_receivable?: string | number | null
}
