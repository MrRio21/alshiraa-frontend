import type { PaginationParams } from '@/types/api.type'
import type { TransportExpense } from '@/features/transport/types/transportExpense.type'

export type TransportExpenseLedgerKind = 'vehicle' | 'trip'

export interface TransportExpenseLedgerAccount {
  id?: number | null
  code: string
  name_ar?: string | null
  name_en?: string | null
}

export interface TransportExpenseLedgerVehicle {
  id: number
  vehicle_code?: string | null
  plate_number?: string | null
  plate_letters_en?: string | null
}

export interface TransportExpenseJournalSummary {
  id: number
  entry_number: string
  entry_date?: string | null
  description?: string | null
}

export interface FinanceTransportExpenseLineItem {
  description: string
  amount: number
}

export interface FinanceTransportExpense extends TransportExpense {
  ledger_kind: TransportExpenseLedgerKind
  ledger_kind_label?: string
  account_code?: string
  account?: TransportExpenseLedgerAccount | null
  transport_order_id?: number | null
  vehicle?: TransportExpenseLedgerVehicle | null
  journal_entry?: TransportExpenseJournalSummary | null
  from_trip?: boolean
  is_purchase_invoice?: boolean
  supplier_id?: number | null
  supplier?: { id: number; name_ar?: string | null; name_en?: string | null; code?: string | null } | null
  invoice_number?: string | null
  classification?: string | null
  line_items?: FinanceTransportExpenseLineItem[] | null
  tax_amount?: string | number | null
  total_amount?: string | number | null
}

export interface PostFinanceTransportExpenseJournalPayload {
  is_purchase_invoice: boolean
  supplier_id?: number | null
  invoice_number?: string | null
  tax_amount?: number | null
  classification?: string | null
  description?: string | null
  amount?: number | null
  items?: FinanceTransportExpenseLineItem[]
  account_id: number
}

export interface CreateFinanceVehicleTransportExpensePayload extends PostFinanceTransportExpenseJournalPayload {
  vehicle_id: number
  expense_date: string
  currency_code?: string
}

export interface FinanceTransportExpenseListParams extends PaginationParams {
  kind?: TransportExpenseLedgerKind
  status?: string
}
