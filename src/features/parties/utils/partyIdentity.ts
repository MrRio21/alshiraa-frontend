import { z } from 'zod'
import type { ExistingParty, PartyIdentity, PartyKind, PartySide } from '../types/party.type'

/** The identity part of the client and supplier forms. */
export const identityFields = {
  legal_type: z.enum(['person', 'company']).nullable(),
  identity_number: z.string().max(50),
  commercial_registration: z.string().max(100),
  tax_number: z.string().max(100),
}

export type IdentityFormValues = { legal_type: 'person' | 'company' | null; identity_number: string; commercial_registration: string; tax_number: string }

export const EMPTY_IDENTITY: IdentityFormValues = { legal_type: null, identity_number: '', commercial_registration: '', tax_number: '' }

/** Same rule as the server: a type, and at least one of its numbers. */
export function checkIdentity(value: IdentityFormValues, ctx: z.RefinementCtx) {
  const issue = (path: keyof IdentityFormValues, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })
  if (!value.legal_type) issue('legal_type', 'حدد النوع: شخص أو شركة')
  else if (value.legal_type === 'person' && !value.identity_number.trim()) issue('identity_number', 'رقم الهوية أو الإقامة مطلوب')
  else if (value.legal_type === 'company' && !value.commercial_registration.trim() && !value.tax_number.trim()) {
    issue('commercial_registration', 'أدخل السجل التجاري أو الرقم الضريبي')
  }
}

export function identityFormValues(party: Partial<PartyIdentity>): IdentityFormValues {
  return {
    legal_type: party.legal_type ?? null,
    identity_number: party.identity_number ?? '',
    commercial_registration: party.commercial_registration ?? '',
    tax_number: party.tax_number ?? '',
  }
}

/** Only the numbers of the chosen type are kept. */
export function identityPayload(value: IdentityFormValues): PartyIdentity {
  const person = value.legal_type === 'person'
  return {
    legal_type: value.legal_type,
    identity_number: person ? value.identity_number.trim() || null : null,
    commercial_registration: person ? null : value.commercial_registration.trim() || null,
    tax_number: person ? null : value.tax_number.trim() || null,
  }
}

export function worksWith(party: Pick<ExistingParty, 'works_with_transport' | 'works_with_yards'>, side: PartySide): boolean {
  return side === 'yards' ? party.works_with_yards : party.works_with_transport
}

/** The general permission, or the yards' own one on the yards' pages. */
export function partyPermissions(kind: PartyKind, action: 'index' | 'show' | 'store', side: PartySide): string[] {
  return side === 'yards' ? [`${kind}.${action}`, `yard-${kind}.${action}`] : [`${kind}.${action}`]
}
