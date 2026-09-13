import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { dailyUpdateKeys, paymentRequestKeys, shipmentKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { followUpService } from '../api/followUpService'
import {
  shipmentChargeService,
  shipmentDeliveryService,
  shipmentDocumentService,
  shipmentPaymentRequestService,
} from '../api/clearanceWorkflowServices'
import { invalidateShipmentLists } from './useShipments'
import type {
  UpdateFollowUpDeliveryOrderInput,
  UpdateShipmentFollowUpInput,
} from '../types/followUp.type'
import type {
  CreateDeliveryDetailInput,
  CreatePaymentRequestInput,
  CreateShipmentChargeInput,
  UpdatePaymentRequestInput,
  UpdateShipmentChargeInput,
  UploadShipmentDocumentInput,
} from '../types/clearanceWorkflow.type'
import { t } from '@/i18n/t'

function invalidateFollowUp(queryClient: ReturnType<typeof useQueryClient>, shipmentId: number) {
  queryClient.invalidateQueries({ queryKey: shipmentKeys.followUp(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.followUpDeliveryOrder(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
  queryClient.invalidateQueries({ queryKey: dailyUpdateKeys.history(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.deliveryDetails(shipmentId) })
  queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
  queryClient.invalidateQueries({ queryKey: ['shipments', shipmentId, 'activity'] })
  invalidateShipmentLists(queryClient)
}

export function useFollowUpUpdateOperational(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateShipmentFollowUpInput) => followUpService.update(shipmentId, data),
    onSuccess: () => {
      invalidateFollowUp(queryClient, shipmentId)
      toast.success(t('تم حفظ بيانات المتابعة'))
    },
  })
}

export function useFollowUpUpdateDeliveryOrder(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateFollowUpDeliveryOrderInput) =>
      followUpService.updateDeliveryOrder(shipmentId, data),
    onSuccess: async (record) => {
      queryClient.setQueryData(shipmentKeys.followUpDeliveryOrder(shipmentId), record)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: shipmentKeys.followUp(shipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.followUpDeliveryOrder(shipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.representativeLists() }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) }),
        queryClient.invalidateQueries({ queryKey: ['shipments', shipmentId, 'activity'] }),
      ])
      invalidateShipmentLists(queryClient)
      toast.success(t('تم حفظ إذن التسليم'))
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
      queryClient.invalidateQueries({ queryKey: ['shipments', shipmentId, 'activity'] })
      toast.success(t('تم إضافة الرسم'))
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
      queryClient.invalidateQueries({ queryKey: ['shipments', shipmentId, 'activity'] })
      toast.success(t('تم تحديث حالة السداد'))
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
      queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['shipments', shipmentId, 'activity'] })
      toast.success(t('تم إرسال طلب السداد إلى الحسابات'))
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
      queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
      toast.success(t('تم تحديث طلب السداد'))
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
      data: CreateDeliveryDetailInput
    }) => shipmentDeliveryService.saveDetails(shipmentId, exists, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.deliveryDetails(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.followUp(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      queryClient.invalidateQueries({ queryKey: ['shipments', shipmentId, 'activity'] })
      toast.success(t('تم حفظ مكان التسليم'))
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
      toast.success(t('تم رفع المستند'))
    },
  })
}

export function useFollowUpUploadChargeInvoice(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ chargeId, file }: { chargeId: number; file: File }) =>
      shipmentChargeService.uploadInvoice(shipmentId, chargeId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      queryClient.invalidateQueries({ queryKey: ['shipments', shipmentId, 'activity'] })
      toast.success(t('تم إرفاق الفاتورة'))
    },
  })
}

export function followUpMutationError(error: unknown, fallback: string): string {
  const fields = getValidationErrors(error)
  if (fields) {
    if (fields.delivery_city_id?.length || fields.location_url?.length) {
      return t('أدخل مدينة التسليم أو رابط موقع التسليم.')
    }
    if (fields.storage_start_date?.length) {
      return t('تاريخ بداية الأرضيات مطلوب عند تفعيل الأرضيات.')
    }
    const first = Object.values(fields).flat()[0]
    if (first) {
      if (/delivery_city_id|location_url|field is required/i.test(first)) {
        return t('أدخل مدينة التسليم أو رابط موقع التسليم.')
      }
      return first
    }
  }
  return getErrorMessage(error, fallback)
}
