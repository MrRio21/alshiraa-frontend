import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import {
  shipmentKeys,
  transportEmptyReturnKeys,
  transportExpenseKeys,
  transportOrderKeys,
  transportPodKeys,
  transportTripKeys,
  transportWorkQueueKeys,
} from '@/lib/query-keys'
import { transportTripService } from '../api/transportTripService'
import { transportTripContainerService } from '../api/transportTripContainerService'
import type {
  AssignTransportTripPayload,
  CancelTransportTripPayload,
  CreateTransportTripPayload,
  TransitionTransportTripPayload,
  TransportTripHistoryParams,
  TransportTripListParams,
  UpdateTransportTripPayload,
} from '../types/transportTrip.type'
import type { AttachTransportTripContainersPayload } from '../types/transportTripContainer.type'
import {
  busyAvailabilityMessage,
  isResourceBusyElsewhere,
} from '../utils/transportTrip.helpers'
import { t } from '@/i18n/t'

function shouldSkipMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

function invalidateTripQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  tripId: number,
  orderId?: number,
  shipmentId?: number
) {
  queryClient.invalidateQueries({ queryKey: transportTripKeys.lists() })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.detail(tripId) })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.statusHistory(tripId) })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.containers(tripId) })
  if (orderId) {
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.containers(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.containerProgress(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(orderId) })
    queryClient.invalidateQueries({ queryKey: transportPodKeys.all })
    queryClient.invalidateQueries({ queryKey: transportExpenseKeys.lists() })
  }
  queryClient.invalidateQueries({ queryKey: transportWorkQueueKeys.lists() })
  // Completing an empty leg records the return; any trip change may move a row.
  queryClient.invalidateQueries({ queryKey: transportEmptyReturnKeys.all })
  if (shipmentId) {
    queryClient.invalidateQueries({ queryKey: transportWorkQueueKeys.detail(shipmentId) })
    queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
  }
}

function tripShipmentId(trip: { transport_order?: { shipment?: { id?: number } | null } | null }): number | undefined {
  return trip.transport_order?.shipment?.id
}

function toastAssignmentWarnings(
  driverAvailability: Parameters<typeof isResourceBusyElsewhere>[0],
  vehicleAvailability: Parameters<typeof isResourceBusyElsewhere>[0],
  excludeTripId?: number
) {
  if (isResourceBusyElsewhere(driverAvailability, excludeTripId)) {
    toast.warning(busyAvailabilityMessage('driver', driverAvailability, excludeTripId))
  }
  if (isResourceBusyElsewhere(vehicleAvailability, excludeTripId)) {
    toast.warning(busyAvailabilityMessage('vehicle', vehicleAvailability, excludeTripId))
  }
}

export function useTransportTrips(params?: TransportTripListParams, enabled = true) {
  return useQuery({
    queryKey: transportTripKeys.list(params as PaginationParams | undefined),
    queryFn: () => transportTripService.getAll(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}

/** Trips history page — one row per transaction, tabs decided by the API. */
export function useTransportTripHistory(params: TransportTripHistoryParams) {
  return useQuery({
    // Under `lists()` so every trip mutation that refreshes trip lists
    // refreshes the history too.
    queryKey: [...transportTripKeys.lists(), 'history', params] as const,
    queryFn: () => transportTripService.getHistory(params),
    placeholderData: keepPreviousData,
  })
}

export function useTransportTrip(id: number | undefined) {
  return useQuery({
    queryKey: transportTripKeys.detail(id!),
    queryFn: () => transportTripService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useTransportTripStatusHistory(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportTripKeys.statusHistory(id!),
    queryFn: () => transportTripService.getStatusHistory(id!),
    enabled: enabled && id !== undefined && id > 0,
    retry: (count, error) => {
      if (isGloballyHandledHttpError(error, 403) || isGloballyHandledHttpError(error, 404)) {
        return false
      }
      return count < 1
    },
  })
}

export function useTransportTripContainers(tripId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportTripKeys.containers(tripId!),
    queryFn: () => transportTripContainerService.getAll(tripId!),
    enabled: enabled && tripId !== undefined && tripId > 0,
  })
}

export function useCreateTransportTrip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTransportTripPayload) => transportTripService.create(data),
    onSuccess: (created) => {
      invalidateTripQueries(
        queryClient,
        created.id,
        created.transport_order_id,
        tripShipmentId(created)
      )
      queryClient.setQueryData(transportTripKeys.detail(created.id), created)
      toast.success(t('تم إنشاء الرحلة بنجاح'))
      toastAssignmentWarnings(created.driver_availability, created.vehicle_availability, created.id)
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل إنشاء الرحلة')))
    },
  })
}

export function useUpdateTransportTrip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTransportTripPayload }) =>
      transportTripService.update(id, data),
    onSuccess: (updated) => {
      invalidateTripQueries(
        queryClient,
        updated.id,
        updated.transport_order_id,
        tripShipmentId(updated)
      )
      queryClient.setQueryData(transportTripKeys.detail(updated.id), updated)
      toast.success(t('تم تحديث الرحلة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث الرحلة')))
    },
  })
}

export function useDeleteTransportTrip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => transportTripService.remove(id),
    onSuccess: (_void, id) => {
      queryClient.invalidateQueries({ queryKey: transportTripKeys.lists() })
      queryClient.removeQueries({ queryKey: transportTripKeys.detail(id) })
      toast.success(t('تم حذف الرحلة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل حذف الرحلة')))
    },
  })
}

export function useAssignTransportTrip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AssignTransportTripPayload }) =>
      transportTripService.assign(id, data),
    onSuccess: (updated) => {
      invalidateTripQueries(
        queryClient,
        updated.id,
        updated.transport_order_id,
        tripShipmentId(updated)
      )
      queryClient.setQueryData(transportTripKeys.detail(updated.id), updated)
      toast.success(t('تم حفظ تعيين السائق والمركبة'))
      toastAssignmentWarnings(updated.driver_availability, updated.vehicle_availability, updated.id)
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تعيين الرحلة')))
    },
  })
}

export function useTransitionTransportTrip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: TransitionTransportTripPayload }) =>
      transportTripService.transition(id, data),
    onSuccess: (updated) => {
      invalidateTripQueries(
        queryClient,
        updated.id,
        updated.transport_order_id,
        tripShipmentId(updated)
      )
      queryClient.setQueryData(transportTripKeys.detail(updated.id), updated)
      toast.success(t('تم تحديث حالة الرحلة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث حالة الرحلة')))
    },
  })
}

export function useCancelTransportTrip() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data?: CancelTransportTripPayload }) =>
      transportTripService.cancel(id, data),
    onSuccess: (updated) => {
      invalidateTripQueries(
        queryClient,
        updated.id,
        updated.transport_order_id,
        tripShipmentId(updated)
      )
      queryClient.setQueryData(transportTripKeys.detail(updated.id), updated)
      toast.success(t('تم إلغاء الرحلة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل إلغاء الرحلة')))
    },
  })
}

export function useAttachTransportTripContainers() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      data,
    }: {
      tripId: number
      orderId?: number
      data: AttachTransportTripContainersPayload
    }) => transportTripContainerService.attach(tripId, data),
    onSuccess: (_attached, { tripId, orderId }) => {
      invalidateTripQueries(queryClient, tripId, orderId)
      toast.success(t('تم ربط الحاوية بالرحلة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل ربط الحاوية')))
    },
  })
}

export function useDetachTransportTripContainer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      tripId,
      tripContainerId,
    }: {
      tripId: number
      orderId?: number
      tripContainerId: number
    }) => transportTripContainerService.detach(tripId, tripContainerId),
    onSuccess: (_void, { tripId, orderId }) => {
      invalidateTripQueries(queryClient, tripId, orderId)
      toast.success(t('تم فصل الحاوية عن الرحلة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل فصل الحاوية')))
    },
  })
}
