export type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
export type AccountKind = 'general' | 'cash_box' | 'bank' | 'partner_current' | 'expense'

/** One node of the chart of accounts (the index returns the whole tree). */
export interface Account {
  id: number
  parent_id: number | null
  code: string
  name_ar: string
  name_en: string | null
  type: AccountType
  kind: AccountKind
  level: number
  is_system: boolean
  is_active: boolean
  has_entries: boolean
  is_postable: boolean
  can_add_child: boolean
  can_delete: boolean
  children?: Account[]
}

export interface AccountOption {
  id: number
  code: string
  name: string
  name_ar: string
  name_en: string | null
  kind: AccountKind
}

export interface AccountCreateInput {
  parent_id: number
  name_ar: string
  name_en?: string | null
}

export interface AccountUpdateInput {
  name_ar?: string
  name_en?: string | null
  is_active?: boolean
}
