export type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
export type AccountKind = 'general' | 'cash_box' | 'bank' | 'wallet' | 'partner_current' | 'expense'

/** Accounts money can be paid from or received into (cash box, bank, wallet, partner). */
export const PAYMENT_SOURCE_KINDS: AccountKind[] = ['cash_box', 'bank', 'wallet', 'partner_current']

/** Of these, the ones that belong to transport or to the yards, never to both. */
export const ONE_SIDED_KINDS: AccountKind[] = ['cash_box', 'bank', 'wallet']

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
  /** Which side of the business uses a cash box, bank, wallet or partner account. */
  works_with_transport?: boolean
  works_with_yards?: boolean
  has_entries: boolean
  is_postable: boolean
  can_add_child: boolean
  /** The yards' chart: false on headings and system accounts. */
  can_edit?: boolean
  can_delete: boolean
  /** Bank accounts: IBAN and the rest (null until saved). */
  bank?: BankDetails | null
  children?: Account[]
}

export interface BankDetails {
  iban: string
  account_number: string | null
  swift_code: string | null
  is_public: boolean
  has_logo: boolean
}

export interface BankDetailsInput {
  iban: string
  account_number?: string | null
  swift_code?: string | null
  is_public: boolean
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
  works_with_transport?: boolean
  works_with_yards?: boolean
}

export interface AccountUpdateInput {
  name_ar?: string
  name_en?: string | null
  is_active?: boolean
  works_with_transport?: boolean
  works_with_yards?: boolean
}
