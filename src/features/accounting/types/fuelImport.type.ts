export type FuelImportStatus = 'processing' | 'failed' | 'draft' | 'confirmed' | 'cancelled'

/** Review screen filters of a statement's lines. */
export type FuelLineFilter = 'no_vehicle' | 'no_driver' | 'deduct' | 'company'

export interface FuelImportSummary {
  lines: number
  no_vehicle: number
  no_driver: number
  deduct: number
  /** null without prices.view */
  deduction_total: string | null
  company_total: string | null
}

/** A fuel card statement (PetroApp…): one uploaded Excel file. */
export interface FuelImport {
  id: number
  number: string
  status: FuelImportStatus
  error: string | null
  file_name: string
  supplier_id: number
  supplier?: { id: number; name: string } | null
  expense_account_id: number
  expense_account?: { id: number; code: string; name: string } | null
  period_from: string | null
  period_to: string | null
  lines_count: number
  total_liters: string
  subtotal: string | null
  tax_amount: string | null
  total: string | null
  summary: FuelImportSummary | null
  purchase_invoice?: { id: number; number: string } | null
  deduction_entry?: { id: number; number: string } | null
  created_by?: string | null
  confirmed_by?: string | null
  cancelled_by?: string | null
  confirmed_at: string | null
  cancelled_at: string | null
  created_at: string | null
}

/** One fill of the statement. */
export interface FuelImportLine {
  id: number
  row_number: number
  invoice_number: string
  plate: string
  vehicle_id: number | null
  vehicle?: { id: number; vehicle_code: string | null; plate: string } | null
  driver_id: number | null
  driver?: { id: number; driver_code: string | null; name: string; compensation_type: string | null } | null
  /** The driver takes a trip allowance (رد سائق): the fill comes off his dues. */
  deduct: boolean
  /** Vehicle / driver set by hand: re-matching keeps it. */
  manual: boolean
  fueled_at: string
  fuel_type: string | null
  liters: string
  price_per_liter: string | null
  net: string | null
  tax: string | null
  total: string | null
  station: string | null
  station_branch: string | null
  delegate: string | null
}

export interface FuelImportListParams {
  page?: number
  status?: FuelImportStatus
}

export interface FuelLineListParams {
  page?: number
  per_page?: number
  filter?: FuelLineFilter
  search?: string
}

export interface FuelImportUploadInput {
  file: File
  supplier_id: number
  expense_account_id: number
}

/** Leave a key out to keep it; null clears it. */
export interface FuelLineInput {
  vehicle_id?: number | null
  driver_id?: number | null
}
