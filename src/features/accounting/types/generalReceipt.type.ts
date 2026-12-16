import type { TransferAccountRef } from './cashTransfer.type'

export type GeneralReceiptType = 'other_income' | 'partner_deposit'

/** Money in that is not a client invoice collection. Never edited: cancelled with a reason. */
/** Totals of the active receipts the list filters match. */
export interface GeneralReceiptSummary {
  active_count: number
  other_income: string
  partner_deposit: string
  tax_amount: string
}

export interface GeneralReceipt {
  id: number
  number: string
  type: GeneralReceiptType
  receipt_date: string
  cash_account: TransferAccountRef | null
  /** The revenue account (other income) or the partner's current account. */
  credit_account: TransferAccountRef | null
  payer_name: string | null
  is_taxable: boolean
  /** Before VAT. */
  subtotal: string
  tax_rate: string
  tax_amount: string
  /** Received in total (subtotal + VAT). */
  amount: string
  reference: string | null
  description: string | null
  has_attachment: boolean
  attachment_name: string | null
  status: 'active' | 'cancelled'
  cancel_reason: string | null
  created_by?: string | null
  cancelled_by?: string | null
  cancelled_at: string | null
  created_at: string | null
}

export interface GeneralReceiptAccountOption {
  id: number
  code: string
  name: string
  kind: string
  /** Only on the treasuries / banks / wallets. */
  balance?: string
}

export interface GeneralReceiptOptions {
  cash_accounts: GeneralReceiptAccountOption[]
  revenue_accounts: GeneralReceiptAccountOption[]
  partner_accounts: GeneralReceiptAccountOption[]
  vat_registered: boolean
  tax_rate: string
}

export interface GeneralReceiptInput {
  type: GeneralReceiptType
  receipt_date: string
  cash_account_id: number
  credit_account_id: number
  /** Before VAT when taxable. */
  amount: string
  is_taxable?: boolean
  payer_name?: string
  reference?: string
  description?: string
  attachment?: File | null
}

export interface GeneralReceiptListParams {
  page?: number
  per_page?: number
  from?: string
  to?: string
  type?: GeneralReceiptType
  account_id?: number
  status?: 'active' | 'cancelled'
}
