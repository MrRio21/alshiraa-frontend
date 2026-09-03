import { axiosInstance } from '@/lib/axios'
import type { FinanceAccount } from '../types/financeAccount.type'

function unwrapAccounts(raw: unknown): FinanceAccount[] {
  if (Array.isArray(raw)) return raw as FinanceAccount[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: FinanceAccount[] }).data
  }
  return []
}

export const accountChartService = {
  tree: async (): Promise<FinanceAccount[]> => {
    const res = await axiosInstance.get<unknown>('/accounts-chart', {
      skipGlobalErrorHandler: true,
    })
    return unwrapAccounts(res.data)
  },
}
