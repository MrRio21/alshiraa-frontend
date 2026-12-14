import { axiosInstance } from '@/lib/axios'
import type { OpeningAccountInput, OpeningBalancesOverview, OpeningCancelKind, OpeningItemInput } from '../types/openingBalance.type'

const BASE = '/accounting/opening-balances'

/** Balances at the start of using the system, all on one opening date. */
export const openingBalancesService = {
  overview: async (): Promise<OpeningBalancesOverview> => {
    const res = await axiosInstance.get<OpeningBalancesOverview>(BASE)
    return res.data
  },

  /** The whole list again; an empty list cancels the accounts entry. */
  saveAccounts: async (accounts: OpeningAccountInput[]): Promise<void> => {
    await axiosInstance.put(`${BASE}/accounts`, { accounts })
  },

  add: async ({ kind, ...data }: OpeningItemInput): Promise<{ id: number; number: string }> => {
    const res = await axiosInstance.post<{ id: number; number: string }>(`${BASE}/${kind}`, data)
    return res.data
  },

  cancel: async (kind: OpeningCancelKind, id: number): Promise<void> => {
    await axiosInstance.post(`${BASE}/${kind}/${id}/cancel`)
  },
}
