import { useMemo } from 'react'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors, isGloballyHandledHttpError } from '@/lib/axios'
import {
  transportOrderKeys,
  transportPodKeys,
  transportTripKeys,
  transportWorkQueueKeys,
} from '@/lib/query-keys'
import { isPodNotFoundError, transportPodService } from '../api/transportPodService'
import type {
  CreateTransportPodPayload,
  FinalizeTransportPodPayload,
  TransportPod,
  TransportPodMutationScope,
  TransportPodPdfFallbackContext,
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

function cachePod(
  queryClient: ReturnType<typeof useQueryClient>,
  tripId: number,
  pod: TransportPod
) {
  const containerId = pod.shipment_container_id ?? null
  queryClient.setQueryData(transportPodKeys.detail(tripId, containerId), pod)
  queryClient.setQueryData<TransportPod[]>(transportPodKeys.list(tripId), (prev) => {
    if (!prev) return [pod]
    const index = prev.findIndex(
      (row) => row.id === pod.id || (row.shipment_container_id ?? null) === containerId
    )
    if (index === -1) return [...prev, pod]
    const next = [...prev]
    next[index] = pod
    return next
  })
}

export function invalidateTransportPodQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  tripId: number,
  orderId?: number
) {
  queryClient.invalidateQueries({ queryKey: transportPodKeys.byTrip(tripId) })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.detail(tripId) })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.lists() })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.containers(tripId) })
  queryClient.invalidateQueries({ queryKey: transportWorkQueueKeys.lists() })
  if (orderId) {
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.containerProgress(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.containers(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
  }
}

export function useTransportPodsForTrips(tripIds: number[], enabled = true) {
  const tripIdsKey = [...new Set(tripIds.filter((id) => id > 0))].sort((a, b) => a - b).join(',')
  const uniqueIds = useMemo(
    () => (tripIdsKey ? tripIdsKey.split(',').map((id) => Number(id)) : []),
    [tripIdsKey]
  )

  const queries = useQueries({
    queries: uniqueIds.map((tripId) => ({
      queryKey: transportPodKeys.list(tripId),
      queryFn: () => transportPodService.listByTripId(tripId),
      enabled,
      retry: (failureCount: number, error: unknown) => {
        if (isPodNotFoundError(error)) return false
        return failureCount < 1
      },
    })),
  })

  const podsByTripId = useMemo(() => {
    const map = new Map<number, TransportPod[]>()
    uniqueIds.forEach((tripId, index) => {
      map.set(tripId, queries[index]?.data ?? [])
    })
    return map
  }, [queries, uniqueIds])

  return {
    podsByTripId,
    isLoading: queries.some((query) => query.isLoading),
    isError: queries.some((query) => query.isError),
  }
}

export function useTransportPods(tripId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportPodKeys.list(tripId!),
    queryFn: () => transportPodService.listByTripId(tripId!),
    enabled: enabled && tripId !== undefined && tripId > 0,
    retry: (failureCount, error) => {
      if (isPodNotFoundError(error)) return false
      return failureCount < 1
    },
  })
}

export function useTransportPod(
  tripId: number | undefined,
  enabled = true,
  shipmentContainerId?: number | null
) {
  return useQuery({
    queryKey: transportPodKeys.detail(tripId!, shipmentContainerId),
    queryFn: async () => {
      try {
        return await transportPodService.getByTripId(tripId!, shipmentContainerId)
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
  mutationFn: (
    args: TransportPodMutationScope & { data: TPayload }
  ) => Promise<TransportPod>,
  successMessage: string,
  errorFallback: string
) {
  return function usePodMutation() {
    const queryClient = useQueryClient()

    return useMutation({
      mutationFn,
      onSuccess: (pod, variables) => {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
        cachePod(queryClient, variables.tripId, pod)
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
  ({ tripId, data, shipmentContainerId }) =>
    transportPodService.create(tripId, data, shipmentContainerId),
  'تم إنشاء مسودة إثبات التسليم',
  'فشل إنشاء إثبات التسليم'
)

export const useUpdateTransportPod = createPodMutationHook<UpdateTransportPodPayload>(
  ({ tripId, data, shipmentContainerId }) =>
    transportPodService.update(tripId, data, shipmentContainerId),
  'تم حفظ بيانات إثبات التسليم',
  'فشل تحديث إثبات التسليم'
)

export const useFinalizeTransportPod = createPodMutationHook<FinalizeTransportPodPayload>(
  ({ tripId, data, shipmentContainerId }) =>
    transportPodService.finalize(tripId, data, shipmentContainerId),
  'تم اعتماد إثبات التسليم للفوترة',
  'فشل اعتماد إثبات التسليم'
)

export function useUploadPodSignature() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      file,
      shipmentContainerId,
    }: TransportPodMutationScope & { file: File }) =>
      transportPodService.uploadSignature(tripId, file, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, pod)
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
    mutationFn: ({ tripId, shipmentContainerId }: TransportPodMutationScope) =>
      transportPodService.deleteSignature(tripId, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, pod)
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
    mutationFn: ({
      tripId,
      file,
      shipmentContainerId,
    }: TransportPodMutationScope & { file: File }) =>
      transportPodService.uploadStamp(tripId, file, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, pod)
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
    mutationFn: ({ tripId, shipmentContainerId }: TransportPodMutationScope) =>
      transportPodService.deleteStamp(tripId, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, pod)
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
    mutationFn: ({ tripId, shipmentContainerId }: TransportPodMutationScope) =>
      transportPodService.generatePdf(tripId, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, pod)
      toast.success('تم تجهيز ملف PDF')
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
    mutationFn: ({ tripId, shipmentContainerId }: TransportPodMutationScope) =>
      transportPodService.regeneratePdf(tripId, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, pod)
      toast.success('تم تحديث ملف PDF')
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, 'فشل تحديث ملف PDF'))
    },
  })
}

export function useDownloadPodPdf() {
  return useMutation({
    mutationFn: async ({
      tripId,
      shipmentContainerId,
      fallback,
    }: TransportPodMutationScope & { fallback?: TransportPodPdfFallbackContext }) => {
      const result = await transportPodService.downloadPdf(
        tripId,
        fallback,
        shipmentContainerId
      )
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
      shipmentContainerId,
      fallback,
    }: TransportPodMutationScope & { fallback?: TransportPodPdfFallbackContext }) => {
      const result = await transportPodService.downloadPdf(
        tripId,
        fallback,
        shipmentContainerId
      )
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
