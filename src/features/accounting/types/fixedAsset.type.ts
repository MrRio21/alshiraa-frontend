export interface FixedAssetCategory {
  id: number
  name_ar: string
  name_en: string | null
  useful_life_months: number
  is_active: boolean
  asset_account: { id: number; code: string; name_ar: string; name_en: string | null } | null
  accumulated_account: { id: number; code: string; name_ar: string; name_en: string | null } | null
}

/** Totals of the active assets (on the books) the list filters match. */
export interface FixedAssetSummary {
  active_count: number
  cost: string
  accumulated_depreciation: string
  book_value: string
}

export interface FixedAsset {
  id: number
  number: string
  name: string
  category: { id: number; name_ar: string; name_en: string | null } | null
  vehicle: { id: number; plate_number: string } | null
  source: 'purchase' | 'opening'
  purchase_invoice: { id: number; number: string } | null
  acquisition_date: string | null
  in_service_date: string | null
  useful_life_months: number
  salvage_value: string
  cost: string
  accumulated_depreciation: string
  book_value: string
  monthly_depreciation: string
  status: 'active' | 'cancelled' | 'disposed'
  notes: string | null
  /** The sale / scrapping that took it off the books (a disposed asset). */
  disposal?: { id: number; number: string; type: FixedAssetDisposalType; disposal_date: string | null; amount: string; gain_loss: string } | null
  has_depreciation?: boolean
  depreciation_history?: { month: string; amount: string }[]
  cancelled_at: string | null
}

export interface FixedAssetListParams {
  search?: string
  category_id?: number
  status?: string
  page?: number
  per_page?: number
}

export interface OpeningAssetInput {
  fixed_asset_category_id: number
  name: string
  vehicle_id: number | null
  acquisition_date: string
  in_service_date: string | null
  opening_date: string
  cost: number
  accumulated_depreciation: number
  useful_life_months: number | null
  salvage_value: number
  notes: string | null
}

export interface FixedAssetUpdateInput {
  name?: string
  vehicle_id?: number | null
  in_service_date?: string | null
  useful_life_months?: number
  salvage_value?: number
  notes?: string | null
}

/** The asset a supplier purchase line buys (the line then debits the category's cost account). */
export interface PurchaseLineAssetInput {
  fixed_asset_category_id: number
  name?: string | null
  in_service_date?: string | null
  useful_life_months?: number | null
  salvage_value?: number | null
}

export interface DepreciationRun {
  id: number
  number: string
  month: string
  total: string
  status: 'posted' | 'cancelled'
  created_by: string | null
  created_at: string | null
  cancel_reason: string | null
  cancelled_at: string | null
  lines: { fixed_asset_id: number; number: string | null; name: string | null; vehicle: string | null; amount: string }[]
}

export interface DepreciationPreview {
  month: string | null
  month_end: string | null
  can_run: boolean
  total: string
  lines: {
    fixed_asset_id: number
    number: string
    name: string
    vehicle_id: number | null
    cost: string
    accumulated_before: string
    amount: string
    book_value_after: string
  }[]
}

export type FixedAssetDisposalType = 'sale' | 'scrap'

/** The asset's values on the day and whether it can leave the books then. */
export interface FixedAssetDisposalPreview {
  disposal_date: string
  cost: string
  accumulated_depreciation: string
  book_value: string
  blocked_reason: string | null
  cash_accounts: { id: number; code: string; name: string; kind: string; balance?: string }[]
  vat_registered: boolean
  tax_rate: string
}

export interface FixedAssetDisposalInput {
  type: FixedAssetDisposalType
  disposal_date: string
  cash_account_id?: number | null
  price?: string
  is_taxable?: boolean
  buyer_name?: string
  reference?: string
  description?: string
  attachment?: File | null
}

export interface FixedAssetDisposal {
  id: number
  number: string
  type: FixedAssetDisposalType
  disposal_date: string | null
  asset: { id: number; number: string; name: string; vehicle: { id: number; plate_number: string } | null } | null
  buyer_name: string | null
  cash_account: { id: number; code: string; name_ar: string; name_en: string | null } | null
  cost: string
  accumulated_depreciation: string
  book_value: string
  is_taxable: boolean
  subtotal: string
  tax_rate: string
  tax_amount: string
  amount: string
  gain_loss: string
  reference: string | null
  description: string | null
  has_attachment: boolean
  attachment_name: string | null
  status: 'active' | 'cancelled'
  cancel_reason: string | null
  created_by?: string | null
  cancelled_by?: string | null
  cancelled_at: string | null
  created_at: string | null
}
