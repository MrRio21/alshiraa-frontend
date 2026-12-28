import { axiosInstance } from '@/lib/axios'
import type { PartyBalance, PartyKind, PartyLookupResult, PartyNumberField, PartySide } from '../types/party.type'

export type PartyLookupParams = Partial<Record<PartyNumberField | 'name', string>>

/** One record per client / supplier over both sides: find it, add it to a side, read its balance. */
export const partyService = {
  lookup: async (kind: PartyKind, params: PartyLookupParams): Promise<PartyLookupResult> => {
    const res = await axiosInstance.get<PartyLookupResult>(`/${kind}/lookup`, { params, skipGlobalErrorHandler: true })
    return res.data
  },

  addToSide: async (kind: PartyKind, id: number, side: PartySide): Promise<void> => {
    await axiosInstance.post(`/${kind}/${id}/activities`, { activity: side })
  },

  balance: async (kind: PartyKind, id: number): Promise<PartyBalance> => {
    const res = await axiosInstance.get<PartyBalance>(`/accounting/party-balances/${kind}/${id}`, { skipGlobalErrorHandler: true })
    return res.data
  },
}
