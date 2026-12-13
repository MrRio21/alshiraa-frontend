/** A year's zakat and income tax as the accountant entered them. */
export interface ZakatTaxAssessment {
  id: number
  number: string
  year: number
  zakat_amount: string
  tax_amount: string
  total: string
  notes: string | null
  status: 'posted' | 'cancelled'
  created_by: string | null
  created_at: string | null
  cancel_reason: string | null
}

export interface ZakatYearRow {
  year: number
  finished: boolean
  assessment: ZakatTaxAssessment | null
}

export interface ZakatTaxInput {
  year: number
  zakat_amount: number
  tax_amount: number
  notes: string | null
}
