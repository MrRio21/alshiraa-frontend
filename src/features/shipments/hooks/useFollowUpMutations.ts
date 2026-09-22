import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { dailyUpdateKeys, paymentRequestKeys, shipmentKeys } from '@/lib/query-keys'
import { axiosInstance, getErrorMessage, getValidationErrors } from '@/lib/axios'
import { followUpService } from '../api/followUpService'
import {
  shipmentChargeService,
  shipmentDeliveryService,
  shipmentDocumentService,
  shipmentPaymentRequestService,
} from '../api/clearanceWorkflowServices'
import { shipmentContainerService } from '../api/shipmentContainerService'
import { invalidateShipmentLists } from './useShipments'
import type {
  FollowUpDeliveryOrder,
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

export function isFollowUpCustomerServiceStageLocked(error: unknown): boolean {
  return /مرحلة خدمة العملاء|customer service/i.test(getErrorMessage(error))
}

async function seedContainerReturnDueDates(shipmentId: number, date: string): Promise<boolean> {
  const containers = await shipmentContainerService.list(shipmentId)
  if (!containers.length) return false
  await Promise.all(
    containers.map((container) =>
      shipmentContainerService.update(shipmentId, container.id, {
        return_due_at: date,
        return_due_date: date,
      })
    )
  )
  return true
}

export async function saveContainerReturnDate(
  shipmentId: number,
  date: string
): Promise<FollowUpDeliveryOrder> {
  const dedicated = await followUpService.getDeliveryOrder(shipmentId)
  let record: FollowUpDeliveryOrder | null = null
  let lastError: unknown = null

  try {
    record = await followUpService.updateDeliveryOrder(shipmentId, {
      container_return_date: date,
    })
  } catch (error) {
    lastError = error
    if (!isFollowUpCustomerServiceStageLocked(error)) throw error
  }

  if (!record && dedicated?.id) {
    try {
      const updated = await shipmentDeliveryService.updateOrder(
        shipmentId,
        dedicated.id,
        { container_return_date: date },
        { skipGlobalErrorHandler: true }
      )
      record = {
        ...dedicated,
        ...updated,
        container_return_date: updated.container_return_date ?? date,
      }
    } catch (error) {
      lastError = error
    }
  }

  if (!record) {
    try {
      const res = await axiosInstance.put<{ container_return_date?: string | null }>(
        `/shipments/${shipmentId}`,
        { container_return_date: date },
        { skipGlobalErrorHandler: true }
      )
      record = {
        ...(dedicated ?? { shipment_id: shipmentId, status: null }),
        container_return_date: res.data.container_return_date ?? date,
      } as FollowUpDeliveryOrder
    } catch (error) {
      lastError = error
    }
  }

  let seededContainers = false
  try {
    seededContainers = await seedContainerReturnDueDates(shipmentId, date)
  } catch (error) {
    lastError = error
  }

  if (!record && seededContainers) {
    record = {
      ...(dedicated ?? { shipment_id: shipmentId, status: null }),
      container_return_date: date,
    } as FollowUpDeliveryOrder
  }

  if (!record) {
    throw lastError instanceof Error
      ? lastError
      : new Error(t('تعذر حفظ موعد رجوع الحاوية'))
  }

  return record
}

export function useUpdateContainerReturnDate(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (date: string) => saveContainerReturnDate(shipmentId, date),
    onSuccess: async (record) => {
      queryClient.setQueryData(shipmentKeys.followUpDeliveryOrder(shipmentId), record)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: shipmentKeys.followUp(shipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.followUpDeliveryOrder(shipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.representativeLists() }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) }),
        queryClient.invalidateQueries({ queryKey: ['shipments', shipmentId, 'activity'] }),
        queryClient.invalidateQueries({ queryKey: shipmentKeys.containers(shipmentId) }),
        queryClient.invalidateQueries({ queryKey: ['containerExtensions'] }),
      ])
      invalidateShipmentLists(queryClient)
      toast.success(t('تم حفظ موعد رجوع الحاوية'))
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
