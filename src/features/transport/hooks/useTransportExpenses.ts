import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import {
  financeTransportExpenseKeys,
  transportExpenseKeys,
  transportOrderKeys,
  transportTripKeys,
} from '@/lib/query-keys'
import { transportExpenseService } from '../api/transportExpenseService'
import {
  extractBlobErrorMessage,
  openBlobInNewTab,
  triggerBlobDownload,
} from '../utils/transportPod.helpers'
import type {
  CancelTransportExpensePayload,
  CreateTransportExpensePayload,
  TransportExpenseListParams,
  UpdateTransportExpensePayload,
} from '../types/transportExpense.type'
import { t } from '@/i18n/t'

function shouldSkipMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

export function invalidateTransportExpenseQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  tripId: number,
  expenseId?: number,
  orderId?: number
) {
  queryClient.invalidateQueries({ queryKey: transportExpenseKeys.lists() })
  queryClient.invalidateQueries({ queryKey: transportExpenseKeys.list(tripId) })
  queryClient.invalidateQueries({ queryKey: financeTransportExpenseKeys.lists() })
  if (expenseId) {
    queryClient.invalidateQueries({
      queryKey: transportExpenseKeys.detail(tripId, expenseId),
    })
  }
  queryClient.invalidateQueries({ queryKey: transportTripKeys.lists() })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.detail(tripId) })
  if (orderId) {
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.containerProgress(orderId) })
  }
}

export function useTransportExpenses(
  tripId: number | undefined,
  params?: TransportExpenseListParams,
  enabled = true
) {
  return useQuery({
    queryKey: transportExpenseKeys.list(tripId!, params),
    queryFn: () => transportExpenseService.getAll(tripId!, params),
    enabled: enabled && tripId !== undefined && tripId > 0,
    placeholderData: keepPreviousData,
  })
}

export function useTransportExpense(
  tripId: number | undefined,
  expenseId: number | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: transportExpenseKeys.detail(tripId!, expenseId!),
    queryFn: () => transportExpenseService.getById(tripId!, expenseId!),
    enabled: enabled && tripId !== undefined && tripId > 0 && expenseId !== undefined && expenseId > 0,
  })
}

export function useCreateTransportExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      data,
    }: {
      tripId: number
      orderId?: number
      data: CreateTransportExpensePayload
    }) => transportExpenseService.create(tripId, data),
    onSuccess: (expense, variables) => {
      invalidateTransportExpenseQueries(
        queryClient,
        variables.tripId,
        expense.id,
        variables.orderId
      )
      toast.success(t('تم إنشاء المصروف قيد المراجعة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل إنشاء المصروف')))
    },
  })
}

export function useUpdateTransportExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      expenseId,
      data,
    }: {
      tripId: number
      expenseId: number
      orderId?: number
      data: UpdateTransportExpensePayload
    }) => transportExpenseService.update(tripId, expenseId, data),
    onSuccess: (expense, variables) => {
      invalidateTransportExpenseQueries(
        queryClient,
        variables.tripId,
        expense.id,
        variables.orderId
      )
      toast.success(t('تم تحديث المصروف'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث المصروف')))
    },
  })
}

export function useApproveTransportExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      expenseId,
    }: {
      tripId: number
      expenseId: number
      orderId?: number
    }) => transportExpenseService.approve(tripId, expenseId),
    onSuccess: (expense, variables) => {
      invalidateTransportExpenseQueries(
        queryClient,
        variables.tripId,
        expense.id,
        variables.orderId
      )
      toast.success(t('تم اعتماد المصروف'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل اعتماد المصروف')))
    },
  })
}

export function useCancelTransportExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      expenseId,
      data,
    }: {
      tripId: number
      expenseId: number
      orderId?: number
      data?: CancelTransportExpensePayload
    }) => transportExpenseService.cancel(tripId, expenseId, data),
    onSuccess: (expense, variables) => {
      invalidateTransportExpenseQueries(
        queryClient,
        variables.tripId,
        expense.id,
        variables.orderId
      )
      toast.success(t('تم إلغاء المصروف'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل إلغاء المصروف')))
    },
  })
}

export function useDeleteTransportExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      expenseId,
    }: {
      tripId: number
      expenseId: number
      orderId?: number
    }) => transportExpenseService.remove(tripId, expenseId),
    onSuccess: (_void, variables) => {
      invalidateTransportExpenseQueries(
        queryClient,
        variables.tripId,
        variables.expenseId,
        variables.orderId
      )
      toast.success(t('تم حذف المصروف'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل حذف المصروف')))
    },
  })
}

export function useUploadTransportExpenseReceipt() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      expenseId,
      file,
    }: {
      tripId: number
      expenseId: number
      orderId?: number
      file: File
    }) => transportExpenseService.uploadReceipt(tripId, expenseId, file),
    onSuccess: (expense, variables) => {
      invalidateTransportExpenseQueries(
        queryClient,
        variables.tripId,
        expense.id,
        variables.orderId
      )
      toast.success(t('تم رفع إيصال المصروف'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل رفع الإيصال')))
    },
  })
}

export function useRemoveTransportExpenseReceipt() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      expenseId,
    }: {
      tripId: number
      expenseId: number
      orderId?: number
    }) => transportExpenseService.removeReceipt(tripId, expenseId),
    onSuccess: (expense, variables) => {
      invalidateTransportExpenseQueries(
        queryClient,
        variables.tripId,
        expense.id,
        variables.orderId
      )
      toast.success(t('تم حذف إيصال المصروف'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل حذف الإيصال')))
    },
  })
}

export function useDownloadTransportExpenseReceipt() {
  return useMutation({
    mutationFn: async ({
      tripId,
      expenseId,
    }: {
      tripId: number
      expenseId: number
    }) => {
      const result = await transportExpenseService.downloadReceipt(tripId, expenseId)
      triggerBlobDownload(result.blob, result.filename)
    },
    onError: async (error: unknown) => {
      const message = await extractBlobErrorMessage(error, t('فشل تحميل الإيصال'))
      toast.error(message)
    },
  })
}

export function useViewTransportExpenseReceipt() {
  return useMutation({
    mutationFn: async ({
      tripId,
      expenseId,
    }: {
      tripId: number
      expenseId: number
    }) => {
      const result = await transportExpenseService.downloadReceipt(tripId, expenseId)
      const opened = openBlobInNewTab(result.blob)
      if (!opened) {
        triggerBlobDownload(result.blob, result.filename)
      }
    },
    onError: async (error: unknown) => {
      const message = await extractBlobErrorMessage(error, t('فشل عرض الإيصال'))
      toast.error(message)
    },
  })
}
