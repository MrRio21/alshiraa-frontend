import type { AccountOption } from './account.type'
export type FinancialReportKey =
  | 'client-statement'
  | 'supplier-statement'
  | 'carrier-statement'
  | 'driver-statement'
  | 'client-aging'
  | 'supplier-aging'
  | 'carrier-aging'
  | 'vehicle-report'
  | 'trial-balance'
  | 'income-statement'
  | 'balance-sheet'
  | 'account-ledger'
  | 'shipment-profitability'

/** Whose a figure is: transport, the yards, or the company's general costs. */
export type ReportSide = 'transport' | 'yards' | 'general'

/** What a sided report was filtered to; both null: the whole company. */
export interface SideFiltered {
  side?: ReportSide | null
  yard_id?: number | null
}

export interface ReportYardOption {
  id: number
  name_ar: string
  name_en: string | null
}

/** The whole company, or the yards' own reports. */
export type ReportScope = 'company' | 'yards'

/** What the yards' reports choose from: the user's yards, the accounts they moved, and the suppliers. */
export interface YardReportOptions {
  yards: ReportYardOption[]
  accounts: AccountOption[]
  suppliers: ReportYardOption[]
}

/** A report the user may run, with the party and period it needs. */
export interface FinancialReportOption {
  key: FinancialReportKey
  label: string
  /** null: the report runs on the whole ledger (no party to pick). */
  party: 'client' | 'supplier' | 'carrier' | 'driver' | 'vehicle' | 'account' | null
  period: 'range' | 'as_of'
  party_optional: boolean
  /** The report can split receivables, payables and deposits per client / supplier / carrier. */
  parties_option?: boolean
  /** The report can run for one side, or one yard. */
  sides?: boolean
}

/** A driver in the driver statement's picker. */
export interface ReportDriverOption {
  id: number
  name: string
  name_en: string | null
}

export interface FinancialReportParams {
  party_id?: number | null
  from?: string
  to?: string
  as_of?: string
  /** 1: split the party accounts per client / supplier / carrier. */
  show_parties?: 1 | null
  side?: ReportSide | null
  yard_id?: number | null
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
  side?: ReportSide
  /** The yard's name, on a yard's movement. */
  yard?: string | null
}

export interface StatementReport extends SideFiltered {
  report: 'client-statement' | 'supplier-statement' | 'carrier-statement' | 'driver-statement'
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
  /** The closing balance of each side. */
  sides?: Partial<Record<ReportSide, string>> | null
}

export type AgingBucket = 'days_90' | 'days_180' | 'days_360' | 'over_360'

export type AgingAmounts = { balance: string; not_due: string; transport?: string; yards?: string } & Record<AgingBucket, string>

export interface AgingReport extends SideFiltered {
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

/** Debit / credit columns of a trial balance row: at the start, in the period, at the end. */
export interface TrialAmounts {
  opening_debit: string
  opening_credit: string
  debit: string
  credit: string
  closing_debit: string
  closing_credit: string
}

/** Each side's part of a figure. */
export type SideAmounts = Partial<Record<ReportSide, string>>

/** Leaf accounts under their main group (the chart's second level), inside their type. */
export interface ReportGroup<Amounts> {
  code: string
  name: string
  rows: (Amounts & SideAmounts & { account_id: number; code: string; name: string; parties?: (Amounts & { party_id: number | null; name: string })[] })[]
  totals: Amounts & SideAmounts
}

export interface TrialBalanceReport extends SideFiltered {
  report: 'trial-balance'
  from: string
  to: string
  show_parties: boolean
  sections: { code: string; name: string; type: string; groups: ReportGroup<TrialAmounts>[]; totals: TrialAmounts & SideAmounts }[]
  totals: TrialAmounts
}

export type AmountGroup = ReportGroup<{ amount: string }>

export interface IncomeStatementReport extends SideFiltered {
  report: 'income-statement'
  from: string
  to: string
  revenue: AmountGroup[]
  expenses: AmountGroup[]
  total_revenue: string
  total_expenses: string
  net_profit: string
  sides?: Record<ReportSide, { revenue: string; expenses: string; net_profit: string }>
}

export interface BalanceSheetReport extends SideFiltered {
  report: 'balance-sheet'
  as_of: string
  show_parties: boolean
  assets: AmountGroup[]
  liabilities: AmountGroup[]
  equity: AmountGroup[]
  /** Revenue less expenses not yet closed into retained earnings. */
  unclosed_profit: string
  total_assets: string
  total_liabilities: string
  total_equity: string
  total_liabilities_equity: string
  balanced: boolean
  sides?: Record<ReportSide, { assets: string; liabilities: string; equity: string; unclosed_profit: string; liabilities_equity: string }>
}

export interface AccountLedgerReport extends SideFiltered {
  report: 'account-ledger'
  party: ReportParty
  from: string
  to: string
  normal: 'debit' | 'credit'
  opening: string
  lines: Omit<StatementLine, 'shipment'>[]
  total_debit: string
  total_credit: string
  closing: string
  sides?: Partial<Record<ReportSide, string>> | null
}

export type FinancialReportResult =
  | StatementReport
  | AgingReport
  | VehicleReport
  | TrialBalanceReport
  | IncomeStatementReport
  | BalanceSheetReport
  | AccountLedgerReport
  | ShipmentProfitabilityReport

/** Revenue and cost of a shipment by kind (VAT excluded), its profit and margin (%, null with no revenue). */
export interface ProfitAmounts {
  transport_revenue: string
  services_revenue: string
  other_revenue: string
  transport_cost: string
  services_cost: string
  other_cost: string
  revenue: string
  cost: string
  profit: string
  margin: string | null
}

export interface ShipmentProfitRow extends ProfitAmounts {
  shipment_id: number
  transaction_number: string | null
  bl_number: string | null
  client: string | null
}

export interface ShipmentProfitabilityReport {
  report: 'shipment-profitability'
  from: string
  to: string
  party: ReportParty | null
  rows: ShipmentProfitRow[]
  totals: ProfitAmounts
}

/** One shipment's profitability (to date, or in a period) with its lines. */
export interface ShipmentProfitability extends ProfitAmounts {
  shipment: { id: number; transaction_number: string | null; bl_number: string | null; client: string | null }
  from: string | null
  to: string | null
  lines: {
    date: string
    document: string
    number: string | null
    account: { code: string; name: string }
    description: string | null
    revenue: string | null
    cost: string | null
  }[]
}
