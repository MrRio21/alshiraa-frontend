import type { YardRef } from './yardInvoice.type'
export interface TransferAccountRef {
  id: number
  code: string
  name_ar: string
  name_en: string | null
}

/** Money moved between two treasuries / banks / wallets. Never edited: cancelled with a reason. */
export interface CashTransfer {
  id: number
  number: string
  /** The yard a yards document belongs to; null on transport's. */
  yard?: YardRef | null
  /** Between transport and that yard: in both sides' lists. */
  between_sides?: boolean
  transfer_date: string
  from_account: TransferAccountRef | null
  to_account: TransferAccountRef | null
  amount: string
  /** Bank fee, paid from the source account. */
  fee: string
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

/** A treasury, bank or wallet with its current balance (for the form). */
export interface TransferAccountOption {
  id: number
  code: string
  name: string
  kind: 'cash_box' | 'bank' | 'wallet'
  balance: string
  /** The yards that use it; none: every yard. */
  yard_ids?: number[]
  /** Transfers between the sides only. */
  side?: 'transport' | 'yards'
}

export interface CashTransferInput {
  /** The yards', and between the sides. */
  yard_id?: number
  transfer_date: string
  from_account_id: number
  to_account_id: number
  amount: string
  fee?: string
  reference?: string
  description?: string
  attachment?: File | null
}

export interface CashTransferListParams {
  page?: number
  per_page?: number
  from?: string
  to?: string
  account_id?: number
  yard_id?: number
  status?: 'active' | 'cancelled'
}
