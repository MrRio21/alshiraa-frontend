import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Client } from '@/features/clients/types/client.type'

/** Backend ContractStatus enum */
export type ContractStatus =
  | 'draft'
  | 'pending_approval'
  | 'active'
  | 'expired'
  | 'cancelled'

/** Backend CargoCategory enum — shared by clearance/transport rates */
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
  approved_at: string | null
  notes: string | null
  clearance_rates_count?: number
  transport_rates_count?: number
  documents_count?: number
  clearance_rates?: ContractClearanceRate[]
  transport_rates?: ContractTransportRate[]
  documents?: ContractDocument[]
  created_by?: number | null
  updated_by?: number | null
}

export interface CreateContractInput {
  client_id: number
  contract_number: string
  start_date: string
  end_date: string
  status?: ContractStatus
  payment_terms_days?: number
  approved_at?: string | null
  notes?: string | null
}

export type UpdateContractInput = Partial<CreateContractInput>

export interface ContractListParams extends PaginationParams {
  /** Not a dedicated Backend filter — search covers contract_number + client names */
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}

export interface ContractClearanceRate extends BaseEntity {
  client_contract_id: number
  cargo_category: CargoCategory
  base_price: number | string
  additional_container_price: number | string | null
  is_active: boolean
}

export interface CreateClearanceRateInput {
  cargo_category: CargoCategory
  base_price: number
  additional_container_price?: number | null
  is_active?: boolean
}

export type UpdateClearanceRateInput = Partial<CreateClearanceRateInput>

export interface ContractTransportRate extends BaseEntity {
  client_contract_id: number
  from_city_id: number
  to_city_id: number
  from_city?: { id: number; name_ar: string; name_en: string | null } | null
  to_city?: { id: number; name_ar: string; name_en: string | null } | null
  cargo_category: CargoCategory
  price: number | string
  is_active: boolean
}

export interface CreateTransportRateInput {
  from_city_id: number
  to_city_id: number
  cargo_category: CargoCategory
  price: number
  is_active?: boolean
}

export type UpdateTransportRateInput = Partial<CreateTransportRateInput>

export interface ContractDocument extends BaseEntity {
  client_contract_id: number
  document_status: ContractDocumentStatus
  original_name: string
  mime_type: string | null
  file_size: number | null
  file_url: string
  uploaded_by: number | null
}

export interface UploadContractDocumentInput {
  file: File
  document_status?: ContractDocumentStatus
  original_name?: string
}

export interface UpdateContractDocumentInput {
  document_status: ContractDocumentStatus
}

export interface NestedRateListParams extends PaginationParams {
  /** `all` includes inactive rates (HasIsActiveFlag) */
  status?: 'active' | 'inactive' | 'all'
}
