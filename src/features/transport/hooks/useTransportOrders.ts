import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import { transportOrderKeys, transportRequestKeys } from '@/lib/query-keys'
import { transportOrderService } from '../api/transportOrderService'
import { transportOrderContainerService } from '../api/transportOrderContainerService'
import { getPaginatedItems } from '@/lib/normalizePagination'
import type {
  AssignTransportOrderPayload,
  AttachTransportOrderContainerPayload,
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
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.containers(orderId) })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(orderId) })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(orderId) })
}

export function useTransportOrders(params?: TransportOrderListParams) {
  return useQuery({
    queryKey: transportOrderKeys.list(params as PaginationParams | undefined),
    queryFn: () => transportOrderService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useTransportOrder(id: number | undefined) {
  return useQuery({
    queryKey: transportOrderKeys.detail(id!),
    queryFn: () => transportOrderService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useTransportOrderCostSummary(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportOrderKeys.costSummary(id!),
    queryFn: () => transportOrderService.getCostSummary(id!),
    enabled: enabled && id !== undefined && id > 0,
  })
}

export function useTransportOrderBillingReadiness(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportOrderKeys.billingReadiness(id!),
    queryFn: () => transportOrderService.getBillingReadiness(id!),
    enabled: enabled && id !== undefined && id > 0,
  })
}

export function useTransportOrderContainers(orderId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportOrderKeys.containers(orderId!),
    queryFn: async () => {
      const result = await transportOrderContainerService.getAll(orderId!)
      return Array.isArray(result) ? result : getPaginatedItems(result)
    },
    enabled: enabled && orderId !== undefined && orderId > 0,
  })
}

export function useCreateTransportOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTransportOrderPayload) => transportOrderService.create(data),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
      queryClient.invalidateQueries({ queryKey: transportRequestKeys.lists() })
      queryClient.setQueryData(transportOrderKeys.detail(created.id), created)
      toast.success('تم إنشاء أمر النقل بنجاح')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل إنشاء أمر النقل'))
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
      toast.success('تم تحديث أمر النقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تحديث أمر النقل'))
    },
  })
}

export function useDeleteTransportOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => transportOrderService.remove(id),
    onSuccess: (_void, id) => {
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
      queryClient.removeQueries({ queryKey: transportOrderKeys.detail(id) })
      toast.success('تم حذف أمر النقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل حذف أمر النقل'))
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
      toast.success('تم تعليم الأمر جاهزاً')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تعليم الأمر جاهزاً'))
    },
  })
}

export function useAssignTransportOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignTransportOrderPayload }) =>
      transportOrderService.assign(id, data),
    onSuccess: (updated) => {
      invalidateOrderQueries(queryClient, updated.id)
      queryClient.setQueryData(transportOrderKeys.detail(updated.id), updated)
      toast.success('تم تعيين السائق والمركبة')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تعيين أمر النقل'))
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
      toast.success('تم إلغاء أمر النقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل إلغاء أمر النقل'))
    },
  })
}

export function useAttachTransportOrderContainer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderId,
      data,
    }: {
      orderId: number
      data: AttachTransportOrderContainerPayload
    }) => transportOrderContainerService.attach(orderId, data),
    onSuccess: (_created, { orderId }) => {
      invalidateOrderQueries(queryClient, orderId)
      toast.success('تم ربط الحاوية')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل ربط الحاوية'))
    },
  })
}

export function useDetachTransportOrderContainer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ orderId, containerId }: { orderId: number; containerId: number }) =>
      transportOrderContainerService.detach(orderId, containerId),
    onSuccess: (_void, { orderId }) => {
      invalidateOrderQueries(queryClient, orderId)
      toast.success('تم فصل الحاوية')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل فصل الحاوية'))
    },
  })
}
