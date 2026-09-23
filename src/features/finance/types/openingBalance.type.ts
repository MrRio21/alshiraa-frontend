export interface OpeningBalanceAccount {
  id: number
  code?: string | null
  name_ar?: string | null
  name_en?: string | null
  parent_code?: string | null
  parent_name_ar?: string | null
  parent_name_en?: string | null
}

export interface OpeningBalanceRow {
  account: OpeningBalanceAccount
  has_opening: boolean
  amount?: string | number | null
  entry_date?: string | null
  entry_number?: string | null
  journal_entry_id?: number | null
  description?: string | null
}

export interface StoreOpeningBalancePayload {
  account_id: number
  amount: number
  entry_date?: string
  notes?: string
}
