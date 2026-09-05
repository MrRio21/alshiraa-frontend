import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type {
  ClientFinanceSummary,
  ClientLedgerEntry,
  ClientLedgerListParams,
  ClientLedgerListResult,
} from '../types/clientLedger.type'

type LedgerPayload = LaravelPaginatedPayload<ClientLedgerEntry> & {
  from_date?: string | null
  to_date?: string | null
  items?: ClientLedgerEntry[]
  pagination?: unknown
}

export const clientLedgerService = {
  list: async (
    clientId: number,
    params?: ClientLedgerListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<ClientLedgerListResult> => {
    const res = await axiosInstance.get<LedgerPayload>(`/clients/${clientId}/ledger`, {
      params,
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    const payload = res.data
    return {
      ...normalizePaginatedResponse(payload),
      from_date: payload.from_date ?? null,
      to_date: payload.to_date ?? null,
    }
  },

  summary: async (clientId: number): Promise<ClientFinanceSummary> => {
    const res = await axiosInstance.get<ClientFinanceSummary>(
      `/clients/${clientId}/finance-summary`,
      { skipGlobalErrorHandler: true }
    )
    return res.data
  },
}
