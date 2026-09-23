import { axiosInstance } from '@/lib/axios'
import type {
  OpeningBalanceRow,
  StoreOpeningBalancePayload,
} from '../types/openingBalance.type'

export const openingBalanceService = {
  list: async (): Promise<OpeningBalanceRow[]> => {
    const res = await axiosInstance.get<OpeningBalanceRow[]>('/opening-balances', {
      skipGlobalErrorHandler: true,
    })
    return Array.isArray(res.data) ? res.data : []
  },

  store: async (payload: StoreOpeningBalancePayload): Promise<unknown> => {
    const res = await axiosInstance.post('/opening-balances', payload, {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },
}
