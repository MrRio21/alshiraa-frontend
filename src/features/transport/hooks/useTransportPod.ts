import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors, isGloballyHandledHttpError } from '@/lib/axios'
import { transportOrderKeys, transportPodKeys, transportTripKeys } from '@/lib/query-keys'
import { isPodNotFoundError, transportPodService } from '../api/transportPodService'
import type {
  CreateTransportPodPayload,
  FinalizeTransportPodPayload,
  TransportPod,
  UpdateTransportPodPayload,
} from '../types/transportPod.type'
import {
  extractBlobErrorMessage,
  openBlobInNewTab,
  shouldRefreshPodOnError,
  triggerBlobDownload,
} from '../utils/transportPod.helpers'

function shouldSkipPodMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

export function invalidateTransportPodQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  tripId: number,
  orderId?: number
) {
  queryClient.invalidateQueries({ queryKey: transportPodKeys.byTrip(tripId) })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.detail(tripId) })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.lists() })
  if (orderId) {
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.containerProgress(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.containers(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
  }
}

export function useTransportPod(tripId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportPodKeys.byTrip(tripId!),
    queryFn: async () => {
      try {
        return await transportPodService.getByTripId(tripId!)
      } catch (error) {
        if (isPodNotFoundError(error)) return null
        throw error
      }
    },
    enabled: enabled && tripId !== undefined && tripId > 0,
    retry: (failureCount, error) => {
      if (isPodNotFoundError(error)) return false
      return failureCount < 1
    },
  })
}

function createPodMutationHook<TPayload>(
  mutationFn: (args: { tripId: number; orderId?: number; data: TPayload }) => Promise<TransportPod>,
  successMessage: string,
  errorFallback: string
) {
  return function usePodMutation() {
    const queryClient = useQueryClient()

    return useMutation({
      mutationFn,
      onSuccess: (pod, variables) => {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
        queryClient.setQueryData(transportPodKeys.byTrip(variables.tripId), pod)
        toast.success(successMessage)
      },
      onError: (error: unknown, variables) => {
        if (shouldRefreshPodOnError(error)) {
          invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
        }
        if (shouldSkipPodMutationToast(error)) return
        toast.error(getErrorMessage(error, errorFallback))
      },
    })
  }
}

export const useCreateTransportPod = createPodMutationHook<CreateTransportPodPayload>(
  ({ tripId, data }) => transportPodService.create(tripId, data),
  'تم إنشاء مسودة إثبات التسليم',
  'فشل إنشاء إثبات التسليم'
)

export const useUpdateTransportPod = createPodMutationHook<UpdateTransportPodPayload>(
  ({ tripId, data }) => transportPodService.update(tripId, data),
  'تم حفظ مسودة إثبات التسليم',
  'فشل تحديث إثبات التسليم'
)

export const useFinalizeTransportPod = createPodMutationHook<FinalizeTransportPodPayload>(
  ({ tripId, data }) => transportPodService.finalize(tripId, data),
  'تم اعتماد إثبات التسليم',
  'فشل اعتماد إثبات التسليم'
)

export function useUploadPodSignature() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId, file }: { tripId: number; orderId?: number; file: File }) =>
      transportPodService.uploadSignature(tripId, file),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      queryClient.setQueryData(transportPodKeys.byTrip(variables.tripId), pod)
      toast.success('تم رفع التوقيع')
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل رفع التوقيع'))
    },
  })
}

export function useDeletePodSignature() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId }: { tripId: number; orderId?: number }) =>
      transportPodService.deleteSignature(tripId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      queryClient.setQueryData(transportPodKeys.byTrip(variables.tripId), pod)
      toast.success('تم حذف التوقيع')
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل حذف التوقيع'))
    },
  })
}

export function useUploadPodStamp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId, file }: { tripId: number; orderId?: number; file: File }) =>
      transportPodService.uploadStamp(tripId, file),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      queryClient.setQueryData(transportPodKeys.byTrip(variables.tripId), pod)
      toast.success('تم رفع الختم')
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل رفع الختم'))
    },
  })
}

export function useDeletePodStamp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId }: { tripId: number; orderId?: number }) =>
      transportPodService.deleteStamp(tripId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      queryClient.setQueryData(transportPodKeys.byTrip(variables.tripId), pod)
      toast.success('تم حذف الختم')
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل حذف الختم'))
    },
  })
}

export function useGeneratePodPdf() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId }: { tripId: number; orderId?: number }) =>
      transportPodService.generatePdf(tripId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      queryClient.setQueryData(transportPodKeys.byTrip(variables.tripId), pod)
      toast.success('تم توليد ملف PDF وقفل إثبات التسليم')
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل توليد ملف PDF'))
    },
  })
}

export function useRegeneratePodPdf() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId }: { tripId: number; orderId?: number }) =>
      transportPodService.regeneratePdf(tripId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      queryClient.setQueryData(transportPodKeys.byTrip(variables.tripId), pod)
      toast.success('تم إعادة توليد ملف PDF')
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل إعادة توليد ملف PDF'))
    },
  })
}

export function useDownloadPodPdf() {
  return useMutation({
    mutationFn: async ({
      tripId,
      podNumber,
    }: {
      tripId: number
      podNumber?: string | null
    }) => {
      const result = await transportPodService.downloadPdf(tripId, podNumber)
      triggerBlobDownload(result.blob, result.filename)
    },
    onError: async (error: unknown) => {
      const message = await extractBlobErrorMessage(error, 'فشل تحميل ملف POD')
      toast.error(message)
    },
  })
}

export function useViewPodPdf() {
  return useMutation({
    mutationFn: async ({
      tripId,
      podNumber,
    }: {
      tripId: number
      podNumber?: string | null
    }) => {
      const result = await transportPodService.downloadPdf(tripId, podNumber)
      const opened = openBlobInNewTab(result.blob)
      if (!opened) {
        triggerBlobDownload(result.blob, result.filename)
      }
    },
    onError: async (error: unknown) => {
      const message = await extractBlobErrorMessage(error, 'فشل عرض ملف POD')
      toast.error(message)
    },
  })
}
