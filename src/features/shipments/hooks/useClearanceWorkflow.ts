import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import {
  clientInvoiceKeys,
  paymentRequestKeys,
  shipmentKeys,
  transportOrderKeys,
  transportWorkQueueKeys,
} from '@/lib/query-keys'
import {
  getErrorMessage,
  getValidationErrors,
  isGloballyHandledHttpError,
} from '@/lib/axios'
import { invalidateShipmentLists } from './useShipments'
import {
  shipmentAssignmentService,
  shipmentChargeService,
  shipmentClearanceService,
  shipmentClosureCheckService,
  shipmentDeliveryService,
  shipmentDocumentService,
  shipmentFinishWithoutTransportService,
  shipmentPaymentRequestService,
  shipmentRequirementService,
  shipmentStageService,
  shipmentUpdateService,
  transportReadinessService,
} from '../api/clearanceWorkflowServices'
import type {
  AssignShipmentInput,
  CreateDeliveryDetailInput,
  CreateDeliveryOrderInput,
  CreateDocumentRequirementInput,
  CreatePaymentRequestInput,
  CreateShipmentChargeInput,
  CreateShipmentClearanceInput,
  CreateShipmentUpdateInput,
  TransferStageInput,
  UpdateClosureCheckInput,
  UpdateDeliveryDetailInput,
  UpdateDeliveryOrderInput,
  UpdateDocumentRequirementInput,
  UpdatePaymentRequestInput,
  UpdateShipmentChargeInput,
  UpdateShipmentClearanceInput,
  UpdateShipmentDocumentInput,
  UpdateShipmentUpdateInput,
  UploadShipmentDocumentInput,
} from '../types/clearanceWorkflow.type'
import type { Shipment, ShipmentStage } from '../types/shipment.type'
import { getRequirementLabel } from '../utils/clearanceWorkflowLabels'
import { t } from '@/i18n/t'

export interface UseTransferShipmentStageOptions {
  getSuccessMessage?: (shipment: Shipment) => string | undefined
}

function showMutationError(error: unknown, fallback: string) {
  if (isGloballyHandledHttpError(error, 409)) return
  // transfer-stage uses skipGlobalErrorHandler; map bare English Forbidden to Arabic.
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    const apiMessage = getErrorMessage(error, '')
    const isGenericForbidden = !apiMessage || /^forbidden\.?$/i.test(apiMessage.trim())
    toast.error(
      isGenericForbidden
        ? t('ليس لديك صلاحية لتنفيذ هذا الإجراء')
        : apiMessage
    )
    return
  }
  const fieldErrors = getValidationErrors(error)
  if (fieldErrors) {
    const missing = fieldErrors.missing_requirements
    if (missing?.length) {
      toast.error(`متطلبات ناقصة: ${missing.map(getRequirementLabel).join('، ')}`)
      return
    }
    toast.error(Object.values(fieldErrors).flat()[0] ?? fallback)
    return
  }
  toast.error(getErrorMessage(error, fallback))
}

// ── Stage ─────────────────────────────────────────────────────────────────────

export function useShipmentStageHistory(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.stageHistory(shipmentId!),
    queryFn: () => shipmentStageService.history(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useTransferShipmentStage(
  shipmentId: number,
  options?: UseTransferShipmentStageOptions
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: TransferStageInput) => shipmentStageService.transfer(shipmentId, data),
    onSuccess: (shipment) => {
      queryClient.setQueryData(shipmentKeys.detail(shipmentId), shipment)
      queryClient.refetchQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      invalidateShipmentLists(queryClient)
      queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: transportOrderKeys.all })
      queryClient.invalidateQueries({ queryKey: transportWorkQueueKeys.all })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.stageHistory(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.assignmentHistory(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      const message =
        options?.getSuccessMessage?.(shipment) ?? t('تم نقل المرحلة بنجاح')
      toast.success(message)
    },
    onError: (error: unknown) => showMutationError(error, t('فشل نقل المرحلة')),
  })
}

export function useFinishWithoutTransport(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (notes?: string | null) =>
      shipmentFinishWithoutTransportService.finish(shipmentId, notes),
    onSuccess: (shipment) => {
      queryClient.setQueryData(shipmentKeys.detail(shipmentId), shipment)
      queryClient.refetchQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      invalidateShipmentLists(queryClient)
      queryClient.invalidateQueries({ queryKey: clientInvoiceKeys.all })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.followUp(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.stageHistory(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.assignmentHistory(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.closureChecks(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.activity(shipmentId) })
      toast.success(t('تم تسليم الشحنة للحسابات'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل إنهاء التخليص بدون نقل')),
  })
}

// ── Assignment ────────────────────────────────────────────────────────────────

export function useShipmentAssignmentHistory(
  shipmentId: number | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: shipmentKeys.assignmentHistory(shipmentId!),
    queryFn: () => shipmentAssignmentService.history(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useAssignShipment(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: AssignShipmentInput) =>
      shipmentAssignmentService.assign(shipmentId, data),
    onSuccess: (shipment) => {
      queryClient.setQueryData(shipmentKeys.detail(shipmentId), shipment)
      queryClient.invalidateQueries({
        queryKey: shipmentKeys.assignmentHistory(shipmentId),
      })
      invalidateShipmentLists(queryClient)
      toast.success(t('تم تعيين الشحنة بنجاح'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل التعيين')),
  })
}

// ── Clearance ─────────────────────────────────────────────────────────────────

export function useShipmentClearance(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.clearance(shipmentId!),
    queryFn: () => shipmentClearanceService.get(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useCreateShipmentClearance(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShipmentClearanceInput) =>
      shipmentClearanceService.create(shipmentId, data),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: shipmentKeys.clearance(shipmentId) })
      queryClient.refetchQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      invalidateShipmentLists(queryClient)
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم إنشاء سجل التخليص'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل إنشاء التخليص')),
  })
}

export function useUpdateShipmentClearance(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateShipmentClearanceInput) =>
      shipmentClearanceService.update(shipmentId, data),
    onSuccess: () => {
      queryClient.refetchQueries({ queryKey: shipmentKeys.clearance(shipmentId) })
      queryClient.refetchQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      invalidateShipmentLists(queryClient)
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم تحديث التخليص'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل تحديث التخليص')),
  })
}

// ── Document Requirements ─────────────────────────────────────────────────────

export function useShipmentDocumentRequirements(
  shipmentId: number | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: shipmentKeys.documentRequirements(shipmentId!),
    queryFn: () => shipmentRequirementService.listDocumentRequirements(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useCreateDocumentRequirement(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateDocumentRequirementInput) =>
      shipmentRequirementService.createDocumentRequirement(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: shipmentKeys.documentRequirements(shipmentId),
      })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تمت إضافة المتطلب'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل إضافة المتطلب')),
  })
}

export function useUpdateDocumentRequirement(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      requirementId,
      data,
    }: {
      requirementId: number
      data: UpdateDocumentRequirementInput
    }) => shipmentRequirementService.updateDocumentRequirement(shipmentId, requirementId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: shipmentKeys.documentRequirements(shipmentId),
      })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم تحديث المتطلب'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل تحديث المتطلب')),
  })
}

export function useDeleteDocumentRequirement(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requirementId: number) =>
      shipmentRequirementService.removeDocumentRequirement(shipmentId, requirementId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: shipmentKeys.documentRequirements(shipmentId),
      })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم حذف المتطلب'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل حذف المتطلب')),
  })
}

export function useShipmentStageRequirements(
  shipmentId: number | undefined,
  params?: { from_stage?: ShipmentStage; to_stage?: ShipmentStage },
  enabled = true
) {
  return useQuery({
    queryKey: shipmentKeys.stageRequirements(shipmentId!, params),
    queryFn: () => shipmentRequirementService.listStageRequirements(shipmentId!, params),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

// ── Documents ─────────────────────────────────────────────────────────────────

export function useShipmentDocuments(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.documents(shipmentId!),
    queryFn: () => shipmentDocumentService.list(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useUploadShipmentDocument(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UploadShipmentDocumentInput) =>
      shipmentDocumentService.upload(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      toast.success(t('تم رفع المستند'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل رفع المستند')),
  })
}

/**
 * Replace by uploading the new file first. The old document is deleted only after
 * a successful upload so a failed replacement cannot remove the existing file.
 */
export function useReplaceShipmentDocument(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      documentId,
      data,
    }: {
      documentId: number
      data: UploadShipmentDocumentInput
    }) => {
      const uploaded = await shipmentDocumentService.upload(shipmentId, data, {
        skipGlobalErrorHandler: true,
      })
      try {
        await shipmentDocumentService.remove(shipmentId, documentId, {
          skipGlobalErrorHandler: true,
        })
      } catch {
        toast.error(t('تم رفع الملف الجديد وتعذر حذف القديم. راجع المستندات.'))
      }
      return uploaded
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      toast.success(t('تم استبدال المستند'))
    },
    onError: (error: unknown) =>
      showMutationError(error, t('فشل استبدال المستند — الملف السابق ما زال محفوظاً')),
  })
}

export function useUpdateShipmentDocument(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      documentId,
      data,
    }: {
      documentId: number
      data: UpdateShipmentDocumentInput
    }) => shipmentDocumentService.update(shipmentId, documentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      toast.success(t('تم تحديث المستند'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل تحديث المستند')),
  })
}

export function useDeleteShipmentDocument(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (documentId: number) =>
      shipmentDocumentService.remove(shipmentId, documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      toast.success(t('تم حذف المستند'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل حذف المستند')),
  })
}

// ── Updates ───────────────────────────────────────────────────────────────────

export function useShipmentUpdates(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.updates(shipmentId!),
    queryFn: () => shipmentUpdateService.list(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useCreateShipmentUpdate(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShipmentUpdateInput) =>
      shipmentUpdateService.create(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.updates(shipmentId) })
      toast.success(t('تم إضافة التحديث'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل إضافة التحديث')),
  })
}

export function useUpdateShipmentUpdateRecord(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      updateId,
      data,
    }: {
      updateId: number
      data: UpdateShipmentUpdateInput
    }) => shipmentUpdateService.update(updateId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.updates(shipmentId) })
      toast.success(t('تم تحديث السجل'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل تحديث السجل')),
  })
}

// ── Delivery ──────────────────────────────────────────────────────────────────

export function useShipmentDeliveryDetails(
  shipmentId: number | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: shipmentKeys.deliveryDetails(shipmentId!),
    queryFn: () => shipmentDeliveryService.getDetails(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useCreateDeliveryDetails(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateDeliveryDetailInput) =>
      shipmentDeliveryService.saveDetails(shipmentId, false, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.deliveryDetails(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم حفظ بيانات التسليم'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل حفظ بيانات التسليم')),
  })
}

export function useUpdateDeliveryDetails(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateDeliveryDetailInput) =>
      shipmentDeliveryService.updateDetails(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.deliveryDetails(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم تحديث بيانات التسليم'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل تحديث بيانات التسليم')),
  })
}

export function useShipmentDeliveryOrders(
  shipmentId: number | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: shipmentKeys.deliveryOrders(shipmentId!),
    queryFn: () => shipmentDeliveryService.listOrders(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useCreateDeliveryOrder(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateDeliveryOrderInput) =>
      shipmentDeliveryService.createOrder(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.deliveryOrders(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم إنشاء أمر التسليم'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل إنشاء أمر التسليم')),
  })
}

export function useUpdateDeliveryOrder(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      orderId,
      data,
    }: {
      orderId: number
      data: UpdateDeliveryOrderInput
    }) => shipmentDeliveryService.updateOrder(shipmentId, orderId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.deliveryOrders(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم تحديث أمر التسليم'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل تحديث أمر التسليم')),
  })
}

export function useDeleteDeliveryOrder(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (orderId: number) =>
      shipmentDeliveryService.removeOrder(shipmentId, orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.deliveryOrders(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم حذف أمر التسليم'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل حذف أمر التسليم')),
  })
}

// ── Charges & Payments ────────────────────────────────────────────────────────

export function useShipmentCharges(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.charges(shipmentId!),
    queryFn: () => shipmentChargeService.list(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useCreateShipmentCharge(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShipmentChargeInput) =>
      shipmentChargeService.create(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم إضافة الرسوم'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل إضافة الرسوم')),
  })
}

export function useUpdateShipmentCharge(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      chargeId,
      data,
    }: {
      chargeId: number
      data: UpdateShipmentChargeInput
    }) => shipmentChargeService.update(shipmentId, chargeId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم تحديث الرسوم'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل تحديث الرسوم')),
  })
}

export function useDeleteShipmentCharge(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (chargeId: number) => shipmentChargeService.remove(shipmentId, chargeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      toast.success(t('تم حذف الرسوم'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل حذف الرسوم')),
  })
}

export function useShipmentPaymentRequests(
  shipmentId: number | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: shipmentKeys.paymentRequests(shipmentId!),
    queryFn: () => shipmentPaymentRequestService.list(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useCreatePaymentRequest(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePaymentRequestInput) =>
      shipmentPaymentRequestService.create(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
      toast.success(t('تم إنشاء طلب الدفع'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل إنشاء طلب الدفع')),
  })
}

export function useUpdatePaymentRequest(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      paymentRequestId,
      data,
    }: {
      paymentRequestId: number
      data: UpdatePaymentRequestInput
    }) => shipmentPaymentRequestService.update(paymentRequestId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.paymentRequests(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.charges(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.transportReadiness(shipmentId) })
      queryClient.invalidateQueries({ queryKey: paymentRequestKeys.lists() })
      toast.success(t('تم تحديث طلب الدفع'))
    },
    onError: (error: unknown) => showMutationError(error, t('فشل تحديث طلب الدفع')),
  })
}

// ── Transport Readiness ───────────────────────────────────────────────────────

export function useTransportReadiness(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.transportReadiness(shipmentId!),
    queryFn: () => transportReadinessService.evaluate(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

// ── Closure Checks ────────────────────────────────────────────────────────────

export function useShipmentClosureChecks(
  shipmentId: number | undefined,
  enabled = true
) {
  return useQuery({
    queryKey: shipmentKeys.closureChecks(shipmentId!),
    queryFn: () => shipmentClosureCheckService.get(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}

export function useUpdateClosureChecks(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateClosureCheckInput) =>
      shipmentClosureCheckService.update(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.closureChecks(shipmentId) })
      toast.success(t('تم تحديث قائمة الإغلاق'))
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        toast.error(t('سجل الإغلاق غير موجود بعد — متاح بعد مرحلة النقل'))
        return
      }
      showMutationError(error, t('فشل تحديث قائمة الإغلاق'))
    },
  })
}
