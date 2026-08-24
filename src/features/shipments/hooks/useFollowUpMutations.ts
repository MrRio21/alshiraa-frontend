import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { dailyUpdateService } from '@/features/daily-updates/api/dailyUpdateService'
import { dailyUpdateKeys, shipmentKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  shipmentChargeService,
  shipmentDeliveryService,
  shipmentDocumentService,
  shipmentPaymentRequestService,
} from '../api/clearanceWorkflowServices'
import { invalidateShipmentLists } from './useShipments'
import type {
  CreateDailyUpdatePayload,
  UpdateDailyUpdatePayload,
} from '@/features/daily-updates/types/dailyUpdate.type'
import type {
  CreateDeliveryDetailInput,
  CreatePaymentRequestInput,
  CreateShipmentChargeInput,
  UpdateDeliveryDetailInput,
  UpdatePaymentRequestInput,
  UpdateShipmentChargeInput,
  UploadShipmentDocumentInput,
} from '../types/clearanceWorkflow.type'

function invalidateFollowUp(queryClient: ReturnType<typeof useQueryClient>, shipmentId: number) {
  queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
  queryClient.invalidateQueries({ queryKey: dailyUpdateKeys.history(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.deliveryDetails(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
  invalidateShipmentLists(queryClient)
}

export function useFollowUpCreateDailyUpdate(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateDailyUpdatePayload) =>
      dailyUpdateService.create(shipmentId, data, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      invalidateFollowUp(queryClient, shipmentId)
      toast.success('تم حفظ التحديث اليومي')
    },
  })
}

export function useFollowUpUpdateDailyUpdate(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateDailyUpdatePayload }) =>
      dailyUpdateService.update(id, data, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      invalidateFollowUp(queryClient, shipmentId)
      toast.success('تم تحديث التحديث اليومي')
    },
  })
}

export function useFollowUpCreateCharge(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShipmentChargeInput) =>
      shipmentChargeService.create(shipmentId, data, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success('تم إضافة الرسم')
    },
  })
}

export function useFollowUpUpdateCharge(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      chargeId,
      data,
    }: {
      chargeId: number
      data: UpdateShipmentChargeInput
    }) => shipmentChargeService.update(shipmentId, chargeId, data, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success('تم تحديث حالة السداد')
    },
  })
}

export function useFollowUpCreatePaymentRequest(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePaymentRequestInput) =>
      shipmentPaymentRequestService.create(shipmentId, data, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      toast.success('تم إرسال طلب السداد إلى الحسابات')
    },
  })
}

export function useFollowUpUpdatePaymentRequest(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      paymentRequestId,
      data,
    }: {
      paymentRequestId: number
      data: UpdatePaymentRequestInput
    }) =>
      shipmentPaymentRequestService.update(paymentRequestId, data, {
        skipGlobalErrorHandler: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success('تم تحديث طلب السداد')
    },
  })
}

export function useFollowUpSaveDelivery(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      exists,
      data,
    }: {
      exists: boolean
      data: CreateDeliveryDetailInput | UpdateDeliveryDetailInput
    }) =>
      exists
        ? shipmentDeliveryService.updateDetails(shipmentId, data)
        : shipmentDeliveryService.createDetails(shipmentId, data as CreateDeliveryDetailInput),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.deliveryDetails(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success('تم حفظ بيانات التسليم')
    },
  })
}

export function useFollowUpUploadDocument(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UploadShipmentDocumentInput) =>
      shipmentDocumentService.upload(shipmentId, data, { skipGlobalErrorHandler: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success('تم رفع المستند')
    },
  })
}

export function followUpMutationError(error: unknown, fallback: string): string {
  const fields = getValidationErrors(error)
  if (fields) {
    const first = Object.values(fields).flat()[0]
    if (first) return first
  }
  return getErrorMessage(error, fallback)
}
