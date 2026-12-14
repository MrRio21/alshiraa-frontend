import { axiosInstance } from '@/lib/axios'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type { ProfitDistribution, ProfitDistributionInput, ProfitDistributionListParams, ProfitDistributionSummary } from '../types/profitDistribution.type'

const BASE = '/accounting/profit-distributions'

/** Profit distributions (توزيع أرباح) and the partners' balances. */
export const profitDistributionsService = {
  list: async (params?: ProfitDistributionListParams): Promise<PaginatedResponse<ProfitDistribution>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ProfitDistribution>>(BASE, { params })
    return normalizePaginatedResponse(res.data)
  },

  summary: async (): Promise<ProfitDistributionSummary> => {
    const res = await axiosInstance.get<ProfitDistributionSummary>(`${BASE}/summary`)
    return res.data
  },

  add: async (data: ProfitDistributionInput): Promise<ProfitDistribution> => {
    const res = await axiosInstance.post<ProfitDistribution>(BASE, data)
    return res.data
  },

  cancel: async (id: number, reason: string): Promise<ProfitDistribution> => {
    const res = await axiosInstance.post<ProfitDistribution>(`${BASE}/${id}/cancel`, { reason })
    return res.data
  },

  pdfPath: (id: number): string => `${BASE}/${id}/pdf`,
}
