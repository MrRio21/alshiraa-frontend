import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { Country } from '@/features/countries/types/country.type'
import type { ClientAttachment } from './clientAttachment.type'
import type { ClientActivity } from './clientActivity'
import type { LegalType } from '@/features/parties/types/party.type'

/** Linked portal user summary on a Client (when `user_id` is set). */
export interface ClientLinkedUser {
  id: number
  name: string
  email: string
}

/** Default follow-up officer summary. */
export interface ClientFollowUpUser {
  id: number
  name: string
  email: string
}

export interface ClientDefaultAgent {
  id: number
  code?: string
  name?: string
  name_ar: string
  name_en: string | null
}

/**
 * Client resource — Backend V5 `ClientResource`
 * (business fields restored + V5 follow-up / portal user / is_active).
 *
 * `name` is a locale-derived accessor from the backend (HasLocalizedNames).
 * It is read-only and must NOT be sent in create/update payloads.
 */
export interface Client extends BaseEntity {
  code: string | null
  user_id: number | null
  user?: ClientLinkedUser | null
  /** Locale-resolved display name (read-only accessor). */
  name: string
  name_ar: string
  name_en: string | null
  legal_type: LegalType | null
  identity_number: string | null
  group_type: string | null
  invoice_type: number
  phone: string | null
  email: string | null
  tax_number: string | null
  commercial_registration: string | null
  cr_expiry_date: string | null
  received_via: string | null
  /** Decimal cast may arrive as string from API. */
  credit_limit: number | string | null
  credit_days: number | null
  country_id: number | null
  country?: Pick<Country, 'id' | 'iso2' | 'name' | 'name_ar' | 'name_en'> | null
  default_payment_responsibility: number
  default_agent_id: number | null
  default_agent?: ClientDefaultAgent | null
  default_follow_up_user_id: number | null
  default_follow_up_user?: ClientFollowUpUser | null
  notes: string | null
  account_number?: string | null
  address?: string | null
  relationship_started_at?: string | null
  show_in_all_branches: boolean
  works_with_transport: boolean
  works_with_yards: boolean
  is_active: boolean
  /** Present when `attachments` is loaded (ClientResource whenLoaded). */
  attachments?: ClientAttachment[]
}

export interface ClientListParams extends PaginationParams {
  country_id?: number
  default_agent_id?: number
  default_follow_up_user_id?: number
  group_type?: string
  activity?: ClientActivity
}

export interface CreateClientInput {
  code?: string | null
  user_id?: number | null
  name_ar: string
  name_en?: string | null
  legal_type?: LegalType | null
  identity_number?: string | null
  group_type?: string | null
  invoice_type?: number
  commercial_registration?: string | null
  tax_number?: string | null
  cr_expiry_date?: string | null
  phone?: string | null
  email?: string | null
  received_via?: string | null
  credit_limit?: number | null
  credit_days?: number | null
  country_id?: number | null
  default_payment_responsibility?: number
  default_agent_id?: number | null
  default_follow_up_user_id?: number | null
  notes?: string | null
  account_number?: string | null
  address?: string | null
  relationship_started_at?: string | null
  show_in_all_branches?: boolean
  works_with_transport?: boolean
  works_with_yards?: boolean
  is_active?: boolean
}

export type UpdateClientInput = Partial<CreateClientInput>
