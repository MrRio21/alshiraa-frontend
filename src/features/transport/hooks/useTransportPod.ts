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
import { t } from '@/i18n/t'

function shouldSkipPodMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

function cachePod(
  queryClient: ReturnType<typeof useQueryClient>,
  tripId: number | undefined,
  orderId: number | undefined,
  pod: TransportPod
) {
  const containerId = pod.shipment_container_id ?? null
  if (tripId) {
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
  if (orderId) {
    queryClient.setQueryData(transportPodKeys.orderDetail(orderId, pod.id), pod)
    queryClient.setQueryData<TransportPod[]>(transportPodKeys.orderList(orderId), (prev) => {
      if (!prev) return [pod]
      const index = prev.findIndex((row) => row.id === pod.id)
      if (index === -1) return [...prev, pod]
      const next = [...prev]
      next[index] = pod
      return next
    })
  }
}

export function invalidateTransportPodQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  tripId?: number,
  orderId?: number
) {
  if (tripId) {
    queryClient.invalidateQueries({ queryKey: transportPodKeys.byTrip(tripId) })
    queryClient.invalidateQueries({ queryKey: transportTripKeys.detail(tripId) })
    queryClient.invalidateQueries({ queryKey: transportTripKeys.lists() })
    queryClient.invalidateQueries({ queryKey: transportTripKeys.containers(tripId) })
  }
  queryClient.invalidateQueries({ queryKey: transportWorkQueueKeys.lists() })
  if (orderId) {
    queryClient.invalidateQueries({ queryKey: transportPodKeys.byOrder(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.containerProgress(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.containers(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
  }
}

export function useTransportPodsForOrder(orderId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportPodKeys.orderList(orderId!),
    queryFn: () => transportPodService.listByOrderId(orderId!),
    enabled: enabled && orderId !== undefined && orderId > 0,
    retry: (failureCount, error) => {
      if (isPodNotFoundError(error)) return false
      return failureCount < 1
    },
  })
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
    args: TransportPodMutationScope & { tripId: number; data: TPayload }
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
        cachePod(queryClient, variables.tripId, variables.orderId, pod)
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
  'تم إثبات التسليم',
  'فشل إثبات التسليم'
)

export function useUploadPodSignature() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      file,
      shipmentContainerId,
    }: TransportPodMutationScope & { tripId: number; file: File }) =>
      transportPodService.uploadSignature(tripId, file, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, variables.orderId, pod)
      toast.success(t('تم رفع التوقيع'))
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل رفع التوقيع')))
    },
  })
}

export function useDeletePodSignature() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId, shipmentContainerId }: TransportPodMutationScope & { tripId: number }) =>
      transportPodService.deleteSignature(tripId, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, variables.orderId, pod)
      toast.success(t('تم حذف التوقيع'))
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل حذف التوقيع')))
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
    }: TransportPodMutationScope & { tripId: number; file: File }) =>
      transportPodService.uploadStamp(tripId, file, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, variables.orderId, pod)
      toast.success(t('تم رفع الختم'))
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل رفع الختم')))
    },
  })
}

export function useDeletePodStamp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId, shipmentContainerId }: TransportPodMutationScope & { tripId: number }) =>
      transportPodService.deleteStamp(tripId, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, variables.orderId, pod)
      toast.success(t('تم حذف الختم'))
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل حذف الختم')))
    },
  })
}

export function useUploadPodSigned() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      orderId,
      podId,
      file,
      shipmentContainerId,
    }: TransportPodMutationScope & { file: File }) => {
      if (orderId && podId) {
        return transportPodService.uploadSignedForOrder(orderId, podId, file)
      }
      if (!tripId) throw new Error('tripId or order pod scope required')
      return transportPodService.uploadSigned(tripId, file, shipmentContainerId)
    },
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, variables.orderId, pod)
      toast.success(t('تم رفع النسخة الموقعة'))
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل رفع النسخة الموقعة')))
    },
  })
}

export function useDeletePodSigned() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      orderId,
      podId,
      shipmentContainerId,
    }: TransportPodMutationScope) => {
      if (orderId && podId) {
        return transportPodService.deleteSignedForOrder(orderId, podId)
      }
      if (!tripId) throw new Error('tripId or order pod scope required')
      return transportPodService.deleteSigned(tripId, shipmentContainerId)
    },
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, variables.orderId, pod)
      toast.success(t('تم حذف النسخة الموقعة'))
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل حذف النسخة الموقعة')))
    },
  })
}

export function useDownloadPodSigned() {
  return useMutation({
    mutationFn: async ({
      tripId,
      orderId,
      podId,
      shipmentContainerId,
    }: TransportPodMutationScope) => {
      const result =
        orderId && podId
          ? await transportPodService.downloadSignedForOrder(orderId, podId)
          : await transportPodService.downloadSigned(tripId!, shipmentContainerId)
      const opened = openBlobInNewTab(result.blob)
      if (!opened) {
        triggerBlobDownload(result.blob, result.filename)
      }
    },
    onError: async (error: unknown) => {
      const message = await extractBlobErrorMessage(error, t('فشل عرض النسخة الموقعة'))
      toast.error(message)
    },
  })
}

export function useGeneratePodPdf() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      orderId,
      podId,
      shipmentContainerId,
    }: TransportPodMutationScope) => {
      if (orderId && podId) {
        return transportPodService.generatePdfForOrder(orderId, podId)
      }
      if (!tripId) throw new Error('tripId or order pod scope required')
      return transportPodService.generatePdf(tripId, shipmentContainerId)
    },
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, variables.orderId, pod)
      toast.success(t('تم تجهيز ملف POD'))
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تجهيز ملف POD')))
    },
  })
}

export function useSendPodToDriver() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ orderId, podId }: { orderId: number; podId: number; tripId?: number }) =>
      transportPodService.sendToDriverForOrder(orderId, podId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, variables.orderId, pod)
      toast.success(t('تم إرسال POD للسائق'))
    },
    onError: (error: unknown) => {
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, t('تعذر إرسال POD للسائق')))
    },
  })
}

export function useRegeneratePodPdf() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId, shipmentContainerId }: TransportPodMutationScope & { tripId: number }) =>
      transportPodService.regeneratePdf(tripId, shipmentContainerId),
    onSuccess: (pod, variables) => {
      invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      cachePod(queryClient, variables.tripId, variables.orderId, pod)
      toast.success(t('تم تحديث ملف POD'))
    },
    onError: (error: unknown, variables) => {
      if (shouldRefreshPodOnError(error)) {
        invalidateTransportPodQueries(queryClient, variables.tripId, variables.orderId)
      }
      if (shouldSkipPodMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث ملف POD')))
    },
  })
}

export function useDownloadPodPdf() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      tripId,
      orderId,
      podId,
      shipmentContainerId,
      fallback,
    }: TransportPodMutationScope & { fallback?: TransportPodPdfFallbackContext }) => {
      const result =
        orderId && podId
          ? await transportPodService.downloadPdfForOrder(orderId, podId, fallback)
          : await transportPodService.downloadPdf(tripId!, fallback, shipmentContainerId)
      triggerBlobDownload(result.blob, result.filename)
      return { orderId, tripId, podId }
    },
    onSuccess: (vars) => {
      if (vars.orderId) {
        queryClient.invalidateQueries({ queryKey: transportPodKeys.byOrder(vars.orderId) })
      }
      if (vars.tripId) {
        queryClient.invalidateQueries({ queryKey: transportPodKeys.byTrip(vars.tripId) })
      }
    },
    onError: async (error: unknown) => {
      const message = await extractBlobErrorMessage(error, t('فشل تنزيل ملف POD'))
      toast.error(message)
    },
  })
}

export function useViewPodPdf() {
  return useMutation({
    mutationFn: async ({
      tripId,
      orderId,
      podId,
      shipmentContainerId,
      fallback,
    }: TransportPodMutationScope & { fallback?: TransportPodPdfFallbackContext }) => {
      const result =
        orderId && podId
          ? await transportPodService.downloadPdfForOrder(orderId, podId, fallback)
          : await transportPodService.downloadPdf(tripId!, fallback, shipmentContainerId)
      const opened = openBlobInNewTab(result.blob)
      if (!opened) {
        triggerBlobDownload(result.blob, result.filename)
      }
    },
    onError: async (error: unknown) => {
      const message = await extractBlobErrorMessage(error, t('فشل عرض ملف POD'))
      toast.error(message)
    },
  })
}
