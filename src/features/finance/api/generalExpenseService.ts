import { axiosInstance } from '@/lib/axios'
import {
  normalizePaginatedResponse,
  type LaravelPaginatedPayload,
} from '@/lib/normalizePagination'
import type { PaginatedResponse } from '@/types/api.type'
import { downloadAuthorizedFile } from '../utils/authorizedDownload'
import type {
  CreateGeneralExpensePayload,
  CreateGeneralExpenseResult,
  GeneralExpense,
  GeneralExpenseListParams,
} from '../types/generalExpense.type'
import { t } from '@/i18n/t'

async function blobAsJsonErrorMessage(blob: Blob, fallback: string): Promise<string> {
  try {
    const text = await blob.text()
    const parsed = JSON.parse(text) as { message?: string }
    if (parsed.message?.trim()) return parsed.message
  } catch {
    // not JSON
  }
  return fallback
}

export const generalExpenseService = {
  list: async (
    params?: GeneralExpenseListParams,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<PaginatedResponse<GeneralExpense>> => {
    const res = await axiosInstance.get<LaravelPaginatedPayload<GeneralExpense>>(
      '/general-expenses',
      { params, skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return normalizePaginatedResponse(res.data)
  },

  getById: async (id: number): Promise<GeneralExpense> => {
    const res = await axiosInstance.get<GeneralExpense>(`/general-expenses/${id}`, {
      skipGlobalErrorHandler: true,
    })
    return res.data
  },

  create: async (
    payload: CreateGeneralExpensePayload,
    options?: { skipGlobalErrorHandler?: boolean }
  ): Promise<CreateGeneralExpenseResult> => {
    const printVoucher = payload.print !== false
    const body = {
      account_id: payload.account_id,
      expense_date: payload.expense_date,
      currency_code: payload.currency_code,
      reference: payload.reference,
      notes: payload.notes,
      lines: payload.lines,
      print: printVoucher,
      download: payload.download === true ? true : undefined,
    }

    if (printVoucher) {
      const res = await axiosInstance.post<Blob>('/general-expenses', body, {
        responseType: 'blob',
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
        timeout: 120_000,
      })
      const blob = res.data
      const contentType = String(res.headers['content-type'] ?? blob.type ?? '')
      if (contentType.includes('application/json')) {
        throw new Error(await blobAsJsonErrorMessage(blob, t('تعذر تسجيل المصروف العام')))
      }
      return { kind: 'voucher', voucher: blob }
    }

    const res = await axiosInstance.post<GeneralExpense>('/general-expenses', body, {
      skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
    })
    return { kind: 'expense', expense: res.data }
  },

  /** Payment voucher PDF for a general expense. */
  print: async (id: number, options?: { download?: boolean }): Promise<Blob> => {
    return downloadAuthorizedFile(`/general-expenses/${id}/print`, {
      download: options?.download ? 1 : undefined,
    })
  },
}
