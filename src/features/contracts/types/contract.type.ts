import type { PlaceSummary } from '@/features/places/types/place.type'
import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Client } from '@/features/clients/types/client.type'

/** Backend ContractStatus enum */
export type ContractStatus =
  | 'draft'
  | 'pending_approval'
  | 'active'
  | 'expired'
  | 'cancelled'

/** Backend CargoCategory enum — used by transport rates */
export type CargoCategory = 'mixed_container' | 'packages' | 'bulk'

/** Backend ContractDocumentStatus enum */
export type ContractDocumentStatus =
  | 'generated'
  | 'sent'
  | 'approved'
  | 'signed'
  | 'archived'

export interface ClientContract extends BaseEntity {
  client_id: number
  client?: Pick<Client, 'id' | 'code' | 'name_ar' | 'name_en'> | null
  contract_number: string
  start_date: string
  end_date: string
  status: ContractStatus
  payment_terms_days: number
  /** A route priced A → B also prices B → A when B → A has no price. */
  reverse_route_same_price?: boolean
  approved_at: string | null
  notes: string | null
  transport_rates_count?: number
  service_rates_count?: number
  documents_count?: number
  transport_rates?: ContractTransportRate[]
  service_rates?: ContractServiceRate[]
  documents?: ContractDocument[]
  created_by?: number | null
  updated_by?: number | null
}

export interface CreateContractInput {
  client_id: number
  start_date: string
  end_date: string
  status?: ContractStatus
  payment_terms_days?: number
  reverse_route_same_price?: boolean
  approved_at?: string | null
  notes?: string | null
}

export type UpdateContractInput = Partial<CreateContractInput>

export interface ContractListParams extends PaginationParams {
  /** Not a dedicated Backend filter — search covers contract_number + client names */
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}

export interface ContractTransportRate extends BaseEntity {
  client_contract_id: number
  from_place_id: number
  to_place_id: number
  from_place?: PlaceSummary | null
  to_place?: PlaceSummary | null
  cargo_category: CargoCategory
  price: number | string
  is_active: boolean
}

export interface CreateTransportRateInput {
  from_place_id: number
  to_place_id: number
  cargo_category: CargoCategory
  price: number
  is_active?: boolean
}

export type UpdateTransportRateInput = Partial<CreateTransportRateInput>

export interface ContractServiceRate extends BaseEntity {
  client_contract_id: number
  service_id: number
  service?: { id: number; code: string | null; name_ar: string; name_en: string | null } | null
  price: number | string
  is_active: boolean
}

export interface CreateServiceRateInput {
  service_id: number
  price: number
  is_active?: boolean
}

export type UpdateServiceRateInput = Partial<CreateServiceRateInput>

/** Which contract a document belongs to (route prefix and permission prefix). */
export type ContractDocumentOwner = 'contract' | 'carrier-contract'

export interface ContractDocument extends BaseEntity {
  client_contract_id: number | null
  carrier_contract_id: number | null
  document_status: ContractDocumentStatus
  original_name: string
  mime_type: string | null
  file_size: number | null
  /** Private file: fetch with the user's token (downloadAuthorizedFile). */
  download_url: string
  uploaded_by: number | null
}

export interface UploadContractDocumentInput {
  file: File
  document_status?: ContractDocumentStatus
}

export interface UpdateContractDocumentInput {
  document_status: ContractDocumentStatus
}

export interface NestedRateListParams extends PaginationParams {
  /** `all` includes inactive rates (HasIsActiveFlag) */
  status?: 'active' | 'inactive' | 'all'
}
