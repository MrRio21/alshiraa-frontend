import { t } from '@/i18n/t'
import { useOpeningPartyOptions } from '../../hooks/useOpeningBalances'
import type { OpeningParty } from '../../types/openingBalance.type'

/** Whose balance it is: transport's, or one yard's (its id). */
export type OpeningSide = 'transport' | number

/** The balances shown: every one, or one side's. */
export type OpeningSideFilter = 'all' | OpeningSide

export const sideOf = (yard: OpeningParty | null): OpeningSide => yard?.id ?? 'transport'

export const sideName = (yard: OpeningParty | null): string => yard?.name_ar ?? t('النقل')

/** What the server gets: a yard's id, or nothing for transport. */
export const sidePayload = (side: OpeningSide | null): { yard_id?: number } => (typeof side === 'number' ? { yard_id: side } : {})

export const inSide = (filter: OpeningSideFilter) => (row: { yard: OpeningParty | null }) => filter === 'all' || sideOf(row.yard) === filter

/** Chosen each time, never assumed. Without yards everything is transport's and nothing is asked. */
export function useOpeningSideChoice(side: OpeningSide | null, enabled: boolean): OpeningSide | null {
  const { data } = useOpeningPartyOptions(enabled)
  return data && data.yards.length === 0 ? 'transport' : side
}
