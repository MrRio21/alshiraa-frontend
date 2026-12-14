import type { TransferAccountRef } from './cashTransfer.type'

export interface ManualEntryLine {
  account: TransferAccountRef | null
  debit: string
  credit: string
  description: string | null
  vehicle: { id: number; plate_number: string } | null
}

/** A manual journal entry (قيد يدوي). Never edited: cancelled with a reason. */
export interface ManualEntry {
  id: number
  number: string
  entry_date: string
  description: string
  reference: string | null
  total: string
  /** Present on a single entry (show / after saving). */
  lines?: ManualEntryLine[]
  has_attachment: boolean
  attachment_name: string | null
  status: 'active' | 'cancelled'
  cancel_reason: string | null
  created_by?: string | null
  cancelled_by?: string | null
  cancelled_at: string | null
  created_at: string | null
}

export interface ManualEntryAccountOption {
  id: number
  code: string
  name: string
}

export interface ManualEntryLineInput {
  account_id: number
  debit?: string
  credit?: string
  description?: string
  vehicle_id?: number | null
}

export interface ManualEntryInput {
  entry_date: string
  description: string
  reference?: string
  lines: ManualEntryLineInput[]
  attachment?: File | null
}

export interface ManualEntryListParams {
  page?: number
  per_page?: number
  from?: string
  to?: string
  account_id?: number
  status?: 'active' | 'cancelled'
}
