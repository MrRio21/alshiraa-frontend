import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { financeTransportExpenseKeys, transportExpenseKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors, isGloballyHandledHttpError } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_EXPENSE_PERMISSIONS } from '@/features/transport/constants/transportExpense.constants'
import { financeTransportExpenseService } from '../api/financeTransportExpenseService'
import {
  extractBlobErrorMessage,
  openBlobInNewTab,
  triggerBlobDownload,
} from '@/features/transport/utils/transportPod.helpers'
import type {
  CreateFinanceVehicleTransportExpensePayload,
  FinanceTransportExpenseListParams,
  PostFinanceTransportExpenseJournalPayload,
} from '../types/financeTransportExpense.type'
import { t } from '@/i18n/t'

export function useFinanceTransportExpenses(
  params?: FinanceTransportExpenseListParams,
  enabled = true
) {
  const canIndex = useAuthStore((state) =>
    state.hasPermission(TRANSPORT_EXPENSE_PERMISSIONS.index)
  )
  return useQuery({
    queryKey: financeTransportExpenseKeys.list(params),
    queryFn: () => financeTransportExpenseService.list(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

function journalErrorToast(error: unknown) {
  if (isGloballyHandledHttpError(error, 403)) {
    toast.error(t('ليس لديك صلاحية لترحيل قيد مصروف النقل'))
    return
  }
  const fields = getValidationErrors(error)
  const firstField = fields ? Object.values(fields).flat()[0] : undefined
  toast.error(firstField || getErrorMessage(error, t('تعذر ترحيل قيد مصروف النقل')))
}

export function usePostFinanceTransportExpenseJournal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      expenseId,
      ...payload
    }: PostFinanceTransportExpenseJournalPayload & { expenseId: number }) =>
      financeTransportExpenseService.postJournal(expenseId, payload),
    onSuccess: (expense) => {
      queryClient.invalidateQueries({ queryKey: financeTransportExpenseKeys.lists() })
      queryClient.invalidateQueries({ queryKey: transportExpenseKeys.lists() })
      toast.success(
        expense.journal_entry?.entry_number
          ? t('تم ترحيل القيد المحاسبي') + ` ${expense.journal_entry.entry_number}`
          : t('تم ترحيل القيد المحاسبي')
      )
    },
    onError: journalErrorToast,
  })
}

export function useCreateFinanceVehicleTransportExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateFinanceVehicleTransportExpensePayload) =>
      financeTransportExpenseService.createVehicle(payload),
    onSuccess: (expense) => {
      queryClient.invalidateQueries({ queryKey: financeTransportExpenseKeys.lists() })
      queryClient.invalidateQueries({ queryKey: transportExpenseKeys.lists() })
      toast.success(
        expense.journal_entry?.entry_number
          ? t('تم ترحيل القيد المحاسبي') + ` ${expense.journal_entry.entry_number}`
          : t('تم ترحيل القيد المحاسبي')
      )
    },
    onError: journalErrorToast,
  })
}

export function useUploadFinanceTransportExpenseReceipt() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ expenseId, file }: { expenseId: number; file: File }) =>
      financeTransportExpenseService.uploadReceipt(expenseId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financeTransportExpenseKeys.lists() })
      queryClient.invalidateQueries({ queryKey: transportExpenseKeys.lists() })
      toast.success(t('تم رفع المستند'))
    },
    onError: (error: unknown) => {
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('فشل رفع المستند')))
    },
  })
}

export function useViewFinanceTransportExpenseReceipt() {
  return useMutation({
    mutationFn: async ({ expenseId }: { expenseId: number }) => {
      const result = await financeTransportExpenseService.downloadReceipt(expenseId)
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
