import type { BaseEntity, PaginationParams } from '@/types/api.type'

export interface GeneralExpenseLine {
  id?: number
  category: string
  description: string
  amount?: string | number | null
  sort_order?: number | null
  receipt_exists?: boolean
}

export interface GeneralExpense extends BaseEntity {
  document_type?: 'general_expense' | string
  expense_number: string
  voucher_number?: string | null
  /** Summary from first line (legacy / display). */
  category: string
  description: string
  amount?: string | number | null
  currency_code?: string | null
  /** Derived from the selected cash/bank account (still returned for display). */
  paid_from?: 'cash' | 'bank' | string | null
  account_id?: number | null
  account?: {
    id: number
    code: string
    name_ar?: string | null
    name_en?: string | null
  } | null
  expense_date?: string | null
  reference?: string | null
  notes?: string | null
  is_purchase_invoice?: boolean
  supplier_id?: number | null
  supplier?: {
    id: number
    code?: string | null
    name_ar?: string | null
    name_en?: string | null
  } | null
  invoice_number?: string | null
  tax_amount?: string | number | null
  receipt_exists?: boolean
  lines?: GeneralExpenseLine[]
  lines_count?: number | null
  created_by?: number | null
  created_by_user?: {
    id: number
    name?: string | null
  } | null
  print_url?: string | null
}

export type GeneralExpenseListParams = PaginationParams

export interface CreateGeneralExpenseLinePayload {
  category?: string
  description: string
  amount: number
  file?: File | null
}

/** POST /general-expenses — one voucher with one or more expense lines. */
export interface CreateGeneralExpensePayload {
  account_id: number
  lines: CreateGeneralExpenseLinePayload[]
  is_purchase_invoice?: boolean
  supplier_id?: number | null
  invoice_number?: string | null
  tax_amount?: number
  expense_date?: string
  currency_code?: string
  reference?: string
  notes?: string
  file?: File | null
  /** Default true — store responds with payment-voucher PDF. */
  print?: boolean
  download?: boolean
}

export type CreateGeneralExpenseResult =
  | { kind: 'voucher'; voucher: Blob }
  | { kind: 'expense'; expense: GeneralExpense }

export interface GeneralExpenseReceiptDownloadResult {
  blob: Blob
  filename: string
  mimeType?: string
}
