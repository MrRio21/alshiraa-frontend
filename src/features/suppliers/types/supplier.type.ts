import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { PartyIdentity, PartySide } from '@/features/parties/types/party.type'
import type { Country } from '@/features/countries/types/country.type'

/** Where the supplier pages are mounted: /suppliers, or /yard-suppliers inside the yards module. */
export interface SupplierPageProps {
  basePath?: '/suppliers' | '/yard-suppliers'
}

export interface Supplier extends BaseEntity, PartyIdentity {
  code: string
  name?: string
  name_ar: string
  name_en: string | null
  phone: string | null
  email: string | null
  country_id: number | null
  country?: Country | null
  is_active: boolean
  works_with_transport: boolean
  works_with_yards: boolean
  credit_days?: number
}

export interface SupplierListParams extends PaginationParams {
  activity?: PartySide
}

export interface CreateSupplierInput extends Partial<PartyIdentity> {
  code?: string | null
  name_ar: string
  name_en?: string | null
  phone?: string | null
  email?: string | null
  country_id?: number | null
  is_active?: boolean
  works_with_transport?: boolean
  works_with_yards?: boolean
  credit_days?: number
}

export type UpdateSupplierInput = Partial<CreateSupplierInput>
