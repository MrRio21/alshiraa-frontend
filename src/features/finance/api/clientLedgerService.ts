import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import type {
  ClientFinanceSummary,
  ClientLedgerEntry,
  ClientLedgerListParams,
} from '../types/clientLedger.type'

export const clientLedgerService = {
  list: async (
    clientId: number,
    params?: Omit<ClientLedgerListParams, 'client_id'>,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<ClientLedgerEntry>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<ClientLedgerEntry>>(
      `/clients/${clientId}/ledger`,
      { params, skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return normalizePaginatedResponse(res.data)
  },

  summary: async (clientId: number): Promise<ClientFinanceSummary> => {
    const res = await axiosInstance.get<ClientFinanceSummary>(
      `/clients/${clientId}/finance-summary`,
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },
}
