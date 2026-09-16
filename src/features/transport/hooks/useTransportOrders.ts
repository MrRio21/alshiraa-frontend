import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import {
  transportOrderKeys,
  transportTripKeys,
  transportWorkQueueKeys,
} from '@/lib/query-keys'
import { transportOrderService } from '../api/transportOrderService'
import { transportOrderContainerService } from '../api/transportOrderContainerService'
import { getPaginatedItems } from '@/lib/normalizePagination'
import type {
  AssignTransportOrderPayload,
  AttachTransportOrderContainerPayload,
  CancelTransportOrderPayload,
  CreateTransportOrderFromShipmentPayload,
  MarkReadyTransportOrderPayload,
  TransportOrder,
  TransportOrderListParams,
  UpdateTransportOrderContainerPlanningPayload,
  UpdateTransportOrderContainerPricePayload,
  UpdateTransportOrderPayload,
} from '../types/transportOrder.type'
import type { CreateTransportContainerMovementPayload } from '../types/transportTrip.type'
import { findActiveTransportOrder } from '../utils/transportOrder.helpers'
import { t } from '@/i18n/t'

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
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.containerProgress(orderId) })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(orderId) })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(orderId) })
  queryClient.invalidateQueries({ queryKey: transportTripKeys.lists() })
}

export function useTransportOrders(params?: TransportOrderListParams, enabled = true) {
  return useQuery({
    queryKey: transportOrderKeys.list(params as PaginationParams | undefined),
    queryFn: () => transportOrderService.getAll(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useTransportOrder(id: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportOrderKeys.detail(id!),
    queryFn: () => transportOrderService.getById(id!),
    enabled: enabled && id !== undefined && id > 0,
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

export function useTransportOrderContainerProgress(orderId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: transportOrderKeys.containerProgress(orderId!),
    queryFn: () => transportOrderService.getContainerProgress(orderId!),
    enabled: enabled && orderId !== undefined && orderId > 0,
  })
}

export function useCreateTransportOrderFromShipment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTransportOrderFromShipmentPayload) =>
      transportOrderService.createFromShipment(data),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.lists() })
      queryClient.invalidateQueries({ queryKey: transportWorkQueueKeys.lists() })
      if (created.shipment_id) {
        queryClient.invalidateQueries({
          queryKey: transportWorkQueueKeys.detail(created.shipment_id),
        })
      }
      queryClient.setQueryData(transportOrderKeys.detail(created.id), created)
      toast.success(t('تم إنشاء أمر النقل بنجاح'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل إنشاء أمر النقل')))
    },
  })
}

export function useActiveTransportOrderForShipment(
  shipmentId: number | undefined,
  enabled = true
) {
  const query = useQuery({
    queryKey: transportOrderKeys.list({ shipment_id: shipmentId, per_page: 10 } as PaginationParams),
    queryFn: () =>
      transportOrderService.getAll({
        shipment_id: shipmentId,
        per_page: 10,
        sort_by: 'created_at',
        sort_dir: 'desc',
      }),
    enabled: enabled && shipmentId !== undefined && shipmentId > 0,
    staleTime: 15_000,
    retry: false,
  })

  const orders: TransportOrder[] = getPaginatedItems(query.data)
  const activeOrder = findActiveTransportOrder(orders)

  return {
    ...query,
    activeOrder,
    orders,
  }
}

export function useUpdateTransportOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTransportOrderPayload }) =>
      transportOrderService.update(id, data),
    onSuccess: (updated) => {
      invalidateOrderQueries(queryClient, updated.id)
      queryClient.setQueryData(transportOrderKeys.detail(updated.id), updated)
      toast.success(t('تم تحديث أمر النقل'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث أمر النقل')))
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
      toast.success(t('تم حذف أمر النقل'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل حذف أمر النقل')))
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
      toast.success(t('تم تعليم الأمر جاهزاً'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تعليم الأمر جاهزاً')))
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
      toast.success(t('تم تعيين السائق والمركبة'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تعيين أمر النقل')))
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
      toast.success(t('تم إلغاء أمر النقل'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل إلغاء أمر النقل')))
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
      toast.success(t('تم ربط الحاوية'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل ربط الحاوية')))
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
      toast.success(t('تم فصل الحاوية'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل فصل الحاوية')))
    },
  })
}

function invalidateContainerWorkQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  orderId: number,
  options?: { includeAggregates?: boolean }
) {
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.containers(orderId) })
  queryClient.invalidateQueries({ queryKey: transportOrderKeys.containerProgress(orderId) })
  if (options?.includeAggregates) {
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(orderId) })
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.billingReadiness(orderId) })
  }
}

export function useUpdateTransportOrderContainerPlanning() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderId,
      containerId,
      data,
    }: {
      orderId: number
      containerId: number
      data: UpdateTransportOrderContainerPlanningPayload
    }) => transportOrderContainerService.updatePlanning(orderId, containerId, data),
    onSuccess: (_updated, { orderId }) => {
      invalidateContainerWorkQueries(queryClient, orderId)
      toast.success(t('تم تحديث بيانات الحاوية'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث بيانات الحاوية')))
    },
  })
}

export function useUpdateTransportOrderContainerPrice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderId,
      containerId,
      data,
    }: {
      orderId: number
      containerId: number
      data: UpdateTransportOrderContainerPricePayload
    }) => transportOrderContainerService.updatePrice(orderId, containerId, data),
    onSuccess: (_updated, { orderId }) => {
      invalidateContainerWorkQueries(queryClient, orderId, { includeAggregates: true })
      toast.success(t('تم تحديث سعر نقل الحاوية'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث سعر نقل الحاوية')))
    },
  })
}

export function useTransportOrderContainerMovements(
  orderId: number | undefined,
  containerId: number | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: transportOrderKeys.containerMovements(orderId!, containerId!),
    queryFn: () => transportOrderContainerService.getMovements(orderId!, containerId!),
    enabled: enabled && orderId !== undefined && orderId > 0 && containerId !== undefined && containerId > 0,
  })
}

export function useCreateTransportContainerMovement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderId,
      containerId,
      data,
    }: {
      orderId: number
      containerId: number
      data: CreateTransportContainerMovementPayload
    }) => transportOrderContainerService.createMovement(orderId, containerId, data),
    onSuccess: (created, { orderId, containerId }) => {
      queryClient.invalidateQueries({
        queryKey: transportOrderKeys.containerMovements(orderId, containerId),
      })
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.containers(orderId) })
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.containerProgress(orderId) })
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.detail(orderId) })
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.costSummary(orderId) })
      queryClient.invalidateQueries({ queryKey: transportTripKeys.lists() })
      queryClient.setQueryData(transportTripKeys.detail(created.id), created)
      toast.success(t('تم تجهيز حركة النقل'))
    },
    onError: (error: unknown) => {
      if (shouldSkipMutationToast(error)) return
      toast.error(getErrorMessage(error, t('فشل تجهيز النقل')))
    },
  })
}
