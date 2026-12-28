import type { ClientActivity } from '@/features/clients/types/clientActivity'

/** Clients and suppliers follow the same rules; the API path tells them apart. */
export type PartyKind = 'clients' | 'suppliers'

/** Side of the business a page belongs to; one record may deal with both. */
export type PartySide = ClientActivity

export type LegalType = 'person' | 'company'

/** Who the client / supplier is: a person by ID number, a company by CR or VAT number. */
export interface PartyIdentity {
  legal_type: LegalType | null
  identity_number: string | null
  commercial_registration: string | null
  tax_number: string | null
}

export type PartyNumberField = Exclude<keyof PartyIdentity, 'legal_type'>

/** A record already in the system, on either side. */
export interface ExistingParty extends PartyIdentity {
  id: number
  code: string | null
  name: string
  phone: string | null
  works_with_transport: boolean
  works_with_yards: boolean
  is_active: boolean
}

export interface PartyLookupResult {
  /** The record holding one of the numbers typed. */
  match: ExistingParty | null
  /** Records with a close name, when no number matches. */
  similar: ExistingParty[]
}

/** What a client owes us / we owe a supplier. transport and total are null for yard-only staff. */
export interface PartyBalance {
  transport: string | null
  yards: string
  total: string | null
  by_yard: { yard_id: number; name: string; balance: string }[]
  deposits: { transport: string | null; yards: string } | null
}
