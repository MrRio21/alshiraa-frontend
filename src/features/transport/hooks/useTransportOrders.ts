import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import { transportOrderKeys } from '@/lib/query-keys'
import { transportOrderService } from '../api/transportOrderService'
import type {
  AssignTransportOrderPayload,
  CancelTransportOrderPayload,
  CreateTransportOrderPayload,
  MarkReadyTransportOrderPayload,
  TransportOrderListParams,
  UpdateTransportOrderPayload,
} from '../types/transportOrder.type'

function shouldSkipMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

function invalidateOrderQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  orderId: number
) {
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(orderId) })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingSummary(orderId) })
}

export function useTransportOrders(params?: TransportOrderListParams) {
  return useQuery({
    queryKey: ['transport-orders', 'list', params] as const,
    queryFn: () => transportOrderService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useTransportOrder(
  id: number | undefined,
  options?: { includeBillingSummary?: boolean }
) {
  return useQuery({
    queryKey: transportOrderKeys.detail(id!),
    queryFn: () =>
      transportOrderService.getById(id!, {
        include_billing_summary: options?.includeBillingSummary,
      }),
    enabled: id !== undefined && id > 0,
  })
}

export function useTransportOrderBillingSummary(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportOrderKeys.billingSummary(id!),
    queryFn: () => transportOrderService.getBillingSummary(id!),
    enabled: enabled && id !== undefined && id > 0,
  })
}

export function useCreateTransportOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTransportOrderPayload) => transportOrderService.create(data),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
      queryClient.setQueryData(transportOrderKeys.detail(created.id), created)
      toast.success('تم إنشاء طلب النقل بنجاح')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل إنشاء طلب النقل'))
    },
  })
}

export function useUpdateTransportOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTransportOrderPayload }) =>
      transportOrderService.update(id, data),
    onSuccess: (updated) => {
      invalidateOrderQueries(queryClient, updated.id)
      queryClient.setQueryData(transportOrderKeys.detail(updated.id), updated)
      toast.success('تم تحديث طلب النقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تحديث طلب النقل'))
    },
  })
}

export function useMarkTransportOrderReady() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data?: MarkReadyTransportOrderPayload }) =>
      transportOrderService.markReady(id, data),
    onSuccess: (updated) => {
      invalidateOrderQueries(queryClient, updated.id)
      queryClient.setQueryData(transportOrderKeys.detail(updated.id), updated)
      toast.success('تم تعليم الطلب جاهزاً لإنشاء الرحلات')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تعليم الطلب جاهزاً'))
    },
  })
}

export function useAssignTransportOrderResponsible() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignTransportOrderPayload }) =>
      transportOrderService.assignResponsibleUser(id, data),
    onSuccess: (updated) => {
      invalidateOrderQueries(queryClient, updated.id)
      queryClient.setQueryData(transportOrderKeys.detail(updated.id), updated)
      toast.success('تم تعيين المسؤول بنجاح')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تعيين المسؤول'))
    },
  })
}

export function useCancelTransportOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CancelTransportOrderPayload }) =>
      transportOrderService.cancel(id, data),
    onSuccess: (updated) => {
      invalidateOrderQueries(queryClient, updated.id)
      queryClient.setQueryData(transportOrderKeys.detail(updated.id), updated)
      toast.success('تم إلغاء طلب النقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل إلغاء طلب النقل'))
    },
  })
}

export function useEvaluateTransportOrderBillingReadiness() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => transportOrderService.evaluateBillingReadiness(id),
    onSuccess: (updated) => {
      invalidateOrderQueries(queryClient, updated.id)
      queryClient.setQueryData(transportOrderKeys.detail(updated.id), updated)
      toast.success('تم تقييم جاهزية الفوترة')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تقييم جاهزية الفوترة'))
    },
  })
}
