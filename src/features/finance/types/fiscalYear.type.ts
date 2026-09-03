export interface FiscalYearWarning {
  type?: string
  severity?: string
  record_id?: number
  reference?: string | null
  date?: string | null
  client?: string | null
  shipment_id?: number | null
  amount?: string | number | null
  message?: string | null
}

export interface FiscalYearPreview {
  year: number
  fiscal_year_end?: string | null
  period_start?: string | null
  period_end?: string | null
  already_closed?: boolean
  last_closed_fiscal_year?: number | null
  revenue_total?: string | number | null
  expenses_total?: string | number | null
  net_profit?: string | number | null
  warnings?: FiscalYearWarning[]
  warning_count?: number
  acknowledgement_required?: boolean
  warnings_hash?: string | null
}

export interface CloseFiscalYearPayload {
  notes?: string
  force?: boolean
  accept_open_operation_warnings?: boolean
  warnings_hash?: string
  acknowledgement_notes?: string
}
