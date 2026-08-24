import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import { transportOrderKeys, transportRequestKeys } from '@/lib/query-keys'
import { transportRequestService } from '../api/transportRequestService'
import type {
  CancelTransportRequestPayload,
  ConvertTransportRequestPayload,
  CreateTransportRequestPayload,
  TransportRequestListParams,
  UpdateTransportRequestPayload,
} from '../types/transportRequest.type'

function shouldSkipMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

function invalidateRequestQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  requestId: number
) {
  queryClient.invalidateQueries({ queryKey: transportRequestKeys.lists() })
  queryClient.invalidateQueries({ queryKey: transportRequestKeys.detail(requestId) })
}

export function useTransportRequests(params?: TransportRequestListParams) {
  return useQuery({
    queryKey: transportRequestKeys.list(params as PaginationParams | undefined),
    queryFn: () => transportRequestService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useTransportRequest(id: number | undefined) {
  return useQuery({
    queryKey: transportRequestKeys.detail(id!),
    queryFn: () => transportRequestService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateTransportRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTransportRequestPayload) => transportRequestService.create(data),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: transportRequestKeys.lists() })
      queryClient.setQueryData(transportRequestKeys.detail(created.id), created)
      toast.success('تم إنشاء طلب النقل بنجاح')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل إنشاء طلب النقل'))
    },
  })
}

export function useUpdateTransportRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTransportRequestPayload }) =>
      transportRequestService.update(id, data),
    onSuccess: (updated) => {
      invalidateRequestQueries(queryClient, updated.id)
      queryClient.setQueryData(transportRequestKeys.detail(updated.id), updated)
      toast.success('تم تحديث طلب النقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تحديث طلب النقل'))
    },
  })
}

export function useDeleteTransportRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => transportRequestService.remove(id),
    onSuccess: (_void, id) => {
      queryClient.invalidateQueries({ queryKey: transportRequestKeys.lists() })
      queryClient.removeQueries({ queryKey: transportRequestKeys.detail(id) })
      toast.success('تم حذف طلب النقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل حذف طلب النقل'))
    },
  })
}

export function useAcceptTransportRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => transportRequestService.accept(id),
    onSuccess: (updated) => {
      invalidateRequestQueries(queryClient, updated.id)
      queryClient.setQueryData(transportRequestKeys.detail(updated.id), updated)
      toast.success('تم قبول طلب النقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل قبول طلب النقل'))
    },
  })
}

export function useCancelTransportRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data?: CancelTransportRequestPayload }) =>
      transportRequestService.cancel(id, data),
    onSuccess: (updated) => {
      invalidateRequestQueries(queryClient, updated.id)
      queryClient.setQueryData(transportRequestKeys.detail(updated.id), updated)
      toast.success('تم إلغاء طلب النقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل إلغاء طلب النقل'))
    },
  })
}

export function useConvertTransportRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ConvertTransportRequestPayload }) =>
      transportRequestService.convertToOrder(id, data),
    onSuccess: (order, { id }) => {
      invalidateRequestQueries(queryClient, id)
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
      queryClient.setQueryData(transportOrderKeys.detail(order.id), order)
      toast.success('تم تحويل الطلب إلى أمر نقل')
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تحويل طلب النقل'))
    },
  })
}
