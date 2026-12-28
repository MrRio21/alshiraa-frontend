import { axiosInstance } from '@/lib/axios'
import type { YardAccountingOptions } from '../types/yardAccounting.type'

export const yardAccountingService = {
  options: async (): Promise<YardAccountingOptions> => {
    const res = await axiosInstance.get<YardAccountingOptions>('/accounting/yard-accounting/options')
    return res.data
  },
}
