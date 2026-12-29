export type VatPeriodMode = 'monthly' | 'quarterly'

/** One VAT period: open (by the setting) or settled. */
export interface VatPeriodRow {
  id?: number
  number?: string
  start: string
  end: string
  status: 'open' | 'settled'
  output_vat: string
  input_vat: string
  net_vat: string
  finished: boolean
  can_settle: boolean
  can_cancel?: boolean
  settled_by?: string | null
  settled_at?: string | null
}

export interface VatPeriodsResult {
  mode: VatPeriodMode
  periods: VatPeriodRow[]
}

export interface VatReturnLine {
  date: string
  kind: string
  type: string | null
  /** The entry that undid this document, its amounts negative. */
  reversed?: boolean
  number: string | null
  taxable_amount: string | null
  vat: string
}

export interface VatReturnSide {
  lines: VatReturnLine[]
  taxable_amount: string
  vat: string
}

export interface VatReturn {
  start: string
  end: string
  settlement: VatPeriodRow | null
  sales: VatReturnSide
  purchases: VatReturnSide
  net_vat: string
}
