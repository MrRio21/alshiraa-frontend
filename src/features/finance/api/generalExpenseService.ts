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
  GeneralExpenseReceiptDownloadResult,
} from '../types/generalExpense.type'
import { parseContentDispositionFilename } from '@/features/transport/utils/transportPod.helpers'
import { buildExpenseReceiptFallbackFilename } from '@/features/transport/utils/transportExpense.helpers'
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

function appendCreateBody(form: FormData, payload: CreateGeneralExpensePayload): void {
  form.append('account_id', String(payload.account_id))
  form.append('is_purchase_invoice', payload.is_purchase_invoice ? '1' : '0')
  form.append('print', payload.print !== false ? '1' : '0')
  if (payload.download === true) form.append('download', '1')
  if (payload.expense_date) form.append('expense_date', payload.expense_date)
  if (payload.currency_code) form.append('currency_code', payload.currency_code)
  if (payload.reference) form.append('reference', payload.reference)
  if (payload.notes) form.append('notes', payload.notes)
  if (payload.supplier_id != null) form.append('supplier_id', String(payload.supplier_id))
  if (payload.invoice_number) form.append('invoice_number', payload.invoice_number)
  if (payload.tax_amount != null) form.append('tax_amount', String(payload.tax_amount))
  if (payload.file instanceof File) form.append('file', payload.file)
  payload.lines.forEach((line, index) => {
    if (line.category) form.append(`lines[${index}][category]`, line.category)
    form.append(`lines[${index}][description]`, line.description)
    form.append(`lines[${index}][amount]`, String(line.amount))
    if (line.file instanceof File) form.append(`lines[${index}][file]`, line.file)
  })
}

function jsonCreateBody(payload: CreateGeneralExpensePayload) {
  return {
    account_id: payload.account_id,
    is_purchase_invoice: payload.is_purchase_invoice === true,
    expense_date: payload.expense_date,
    currency_code: payload.currency_code,
    reference: payload.reference,
    notes: payload.notes,
    supplier_id: payload.supplier_id,
    invoice_number: payload.invoice_number,
    tax_amount: payload.tax_amount,
    lines: payload.lines.map((line) => ({
      category: line.category,
      description: line.description,
      amount: line.amount,
    })),
    print: payload.print !== false,
    download: payload.download === true ? true : undefined,
  }
}

function hasUpload(payload: CreateGeneralExpensePayload): boolean {
  return (
    payload.file instanceof File || payload.lines.some((line) => line.file instanceof File)
  )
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
    const useForm = hasUpload(payload)

    if (printVoucher) {
      if (useForm) {
        const form = new FormData()
        appendCreateBody(form, payload)
        const res = await axiosInstance.post<Blob>('/general-expenses', form, {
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

      const res = await axiosInstance.post<Blob>('/general-expenses', jsonCreateBody(payload), {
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

    if (useForm) {
      const form = new FormData()
      appendCreateBody(form, payload)
      const res = await axiosInstance.post<GeneralExpense>('/general-expenses', form, {
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
        timeout: 120_000,
      })
      return { kind: 'expense', expense: res.data }
    }

    const res = await axiosInstance.post<GeneralExpense>(
      '/general-expenses',
      jsonCreateBody(payload),
      { skipGlobalErrorHandler: options?.skipGlobalErrorHandler }
    )
    return { kind: 'expense', expense: res.data }
  },

  /** Payment voucher PDF for a general expense. */
  print: async (id: number, options?: { download?: boolean }): Promise<Blob> => {
    return downloadAuthorizedFile(`/general-expenses/${id}/print`, {
      download: options?.download ? 1 : undefined,
    })
  },

  uploadReceipt: async (expenseId: number, file: File): Promise<GeneralExpense> => {
    const form = new FormData()
    form.append('file', file)
    const res = await axiosInstance.post<GeneralExpense>(
      `/general-expenses/${expenseId}/receipt`,
      form,
      { timeout: 60_000, skipGlobalErrorHandler: true }
    )
    return res.data
  },

  downloadReceipt: async (expenseId: number): Promise<GeneralExpenseReceiptDownloadResult> => {
    const res = await axiosInstance.get<Blob>(`/general-expenses/${expenseId}/receipt`, {
      responseType: 'blob',
      timeout: 60_000,
      skipGlobalErrorHandler: true,
    })
    const disposition = res.headers['content-disposition'] as string | undefined
    const mimeType = (res.headers['content-type'] as string | undefined) ?? res.data.type
    const filename =
      parseContentDispositionFilename(disposition) ??
      buildExpenseReceiptFallbackFilename(expenseId, mimeType)
    return { blob: res.data, filename, mimeType }
  },
}
