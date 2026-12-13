export type FinancialReportKey =
  | 'client-statement'
  | 'supplier-statement'
  | 'carrier-statement'
  | 'client-aging'
  | 'supplier-aging'
  | 'carrier-aging'
  | 'vehicle-report'

/** A report the user may run, with the party and period it needs. */
export interface FinancialReportOption {
  key: FinancialReportKey
  label: string
  party: 'client' | 'supplier' | 'carrier' | 'vehicle'
  period: 'range' | 'as_of'
  party_optional: boolean
}

export interface FinancialReportParams {
  party_id?: number | null
  from?: string
  to?: string
  as_of?: string
}

export interface ReportParty {
  id: number
  name: string
  code: string | null
}

export interface StatementLine {
  date: string
  document: string
  number: string
  shipment: string | null
  description: string | null
  debit: string
  credit: string
  balance: string
}

export interface StatementReport {
  report: 'client-statement' | 'supplier-statement' | 'carrier-statement'
  party: ReportParty
  from: string
  to: string
  /** debit: the balance is what the client owes; credit: what we owe. */
  normal: 'debit' | 'credit'
  opening: string
  lines: StatementLine[]
  total_debit: string
  total_credit: string
  closing: string
  deposits_balance: string | null
}

export type AgingBucket = 'days_90' | 'days_180' | 'days_360' | 'over_360'

export type AgingAmounts = { balance: string; not_due: string } & Record<AgingBucket, string>

export interface AgingReport {
  report: 'client-aging' | 'supplier-aging' | 'carrier-aging'
  party: ReportParty | null
  as_of: string
  buckets: AgingBucket[]
  rows: (AgingAmounts & { party_id: number; code: string | null; name: string })[]
  totals: AgingAmounts
}

export interface VehicleReport {
  report: 'vehicle-report'
  party: ReportParty
  from: string
  to: string
  completed_trips: number
  revenue: { code: string; name: string; amount: string }[]
  expenses: { code: string; name: string; amount: string }[]
  total_revenue: string
  total_expenses: string
  net: string
  trips: { trip_number: string; completed_at: string | null; revenue: string; expenses: string; net: string }[]
  /** The vehicle's fixed asset at the end of the range (its depreciation is in the expenses). */
  asset?: { number: string; name: string; cost: string; accumulated_depreciation: string; book_value: string } | null
}

export type FinancialReportResult = StatementReport | AgingReport | VehicleReport
