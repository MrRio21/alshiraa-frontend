import type { PaginationParams } from '@/types/api.type'

export type ClientDepositType = 'receipt' | 'refund'
export type ClientDepositStatus = 'active' | 'cancelled'

interface NamedRef {
  id: number
  name_ar: string | null
  name_en: string | null
}

/** A client deposit (أمانة عميل): receipt or refund. `amount` is null without prices.view. */
/** Totals of the active deposits the list filters match; amounts are null without prices.view. */
export interface ClientDepositSummary {
  active_count: number
  received: string | null
  refunded: string | null
  net: string | null
}

export interface ClientDeposit {
  id: number
  number: string
  type: ClientDepositType
  client_id: number
  client?: NamedRef | null
  deposit_date: string
  amount: string | null
  cash_account?: (NamedRef & { code: string }) | null
  description: string | null
  has_attachment: boolean
  attachment_name: string | null
  journal_entry?: { id: number; entry_number: string; status: string } | null
  status: ClientDepositStatus
  cancelled_at: string | null
  created_at: string
}

export interface ClientDepositListParams extends PaginationParams {
  search?: string
  type?: ClientDepositType
}

export interface ClientDepositInput {
  client_id?: number
  deposit_date: string
  amount: number
  cash_account_id: number
  description: string | null
  attachment?: File | null
  remove_attachment?: boolean
}
