import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { generalExpenseKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import type { PaginationParams } from '@/types/api.type'
import { generalExpenseService } from '../api/generalExpenseService'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import type {
  CreateGeneralExpensePayload,
  CreateGeneralExpenseResult,
  GeneralExpenseListParams,
} from '../types/generalExpense.type'
import { t } from '@/i18n/t'
import {
  extractBlobErrorMessage,
  openBlobInNewTab,
  triggerBlobDownload,
} from '@/features/transport/utils/transportPod.helpers'

export function useGeneralExpenses(params?: GeneralExpenseListParams, enabled = true) {
  const canIndex = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.expensesIndex))
  return useQuery({
    queryKey: generalExpenseKeys.list(params as PaginationParams | undefined),
    queryFn: () => generalExpenseService.list(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useCreateGeneralExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateGeneralExpensePayload) =>
      generalExpenseService.create(payload, { skipGlobalErrorHandler: true }),
    onSuccess: (result: CreateGeneralExpenseResult) => {
      queryClient.invalidateQueries({ queryKey: generalExpenseKeys.all })
      if (result.kind === 'expense') {
        toast.success(
          result.expense.expense_number || result.expense.voucher_number
            ? `تم تسجيل المصروف ${result.expense.voucher_number ?? result.expense.expense_number}`
            : t('تم تسجيل المصروف العام')
        )
        return
      }
      toast.success(t('تم تسجيل المصروف العام وطباعة القسيمة'))
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لتسجيل مصروف عام'))
        return
      }
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('تعذر تسجيل المصروف العام')))
    },
  })
}

export function useUploadGeneralExpenseReceipt() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ expenseId, file }: { expenseId: number; file: File }) =>
      generalExpenseService.uploadReceipt(expenseId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: generalExpenseKeys.all })
      toast.success(t('تم رفع المستند'))
    },
    onError: (error: unknown) => {
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('فشل رفع المستند')))
    },
  })
}

export function useViewGeneralExpenseReceipt() {
  return useMutation({
    mutationFn: async ({ expenseId }: { expenseId: number }) => {
      const result = await generalExpenseService.downloadReceipt(expenseId)
      const opened = openBlobInNewTab(result.blob)
      if (!opened) {
        triggerBlobDownload(result.blob, result.filename)
      }
    },
    onError: async (error: unknown) => {
      const message = await extractBlobErrorMessage(error, t('فشل عرض المستند'))
      toast.error(message)
    },
  })
}
