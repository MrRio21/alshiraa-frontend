export type FinanceAccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'

export type PostingAccountKind = 'treasury' | 'bank'

export interface FinanceAccount {
  id: number
  parent_id?: number | null
  code: string
  name_ar: string
  name_en?: string | null
  type?: FinanceAccountType | string | null
  is_header?: boolean
  is_system?: boolean
  is_active?: boolean
  children?: FinanceAccount[]
}

export interface CreatePostingAccountPayload {
  name_ar: string
  name_en: string
  code?: string
  is_active?: boolean
}
