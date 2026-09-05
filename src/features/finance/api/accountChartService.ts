import { axiosInstance } from '@/lib/axios'
import type {
  CreatePostingAccountPayload,
  FinanceAccount,
} from '../types/financeAccount.type'

function unwrapAccounts(raw: unknown): FinanceAccount[] {
  if (Array.isArray(raw)) return raw as FinanceAccount[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: FinanceAccount[] }).data
  }
  return []
}

function unwrapAccount(raw: unknown): FinanceAccount {
  if (raw && typeof raw === 'object' && 'id' in raw && 'code' in raw) {
    return raw as FinanceAccount
  }
  if (raw && typeof raw === 'object' && 'data' in raw) {
    return unwrapAccount((raw as { data: unknown }).data)
  }
  return raw as FinanceAccount
}

export const accountChartService = {
  tree: async (): Promise<FinanceAccount[]> => {
    const res = await axiosInstance.get<unknown>('/accounts-chart', {
      skipGlobalErrorHandler: true,
    })
    return unwrapAccounts(res.data)
  },

  createTreasury: async (
    payload: CreatePostingAccountPayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<FinanceAccount> => {
    const res = await axiosInstance.post<unknown>('/accounts-chart/treasuries', payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return unwrapAccount(res.data)
  },

  createBank: async (
    payload: CreatePostingAccountPayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<FinanceAccount> => {
    const res = await axiosInstance.post<unknown>('/accounts-chart/banks', payload, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return unwrapAccount(res.data)
  },

  /** Cash/bank headers with posting children for confirm-payment pickers. */
  cashBank: async (options?: { skipGlobalErrorHandler?: boolean }): Promise<FinanceAccount[]> => {
    const res = await axiosInstance.get<unknown>('/accounts-chart/cash-bank', {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return unwrapAccounts(res.data)
  },
}
