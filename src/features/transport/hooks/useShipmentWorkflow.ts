import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import {
  clientInvoiceKeys,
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
  shipmentChargeService,
  shipmentDocumentService,
  shipmentStageService,
} from '../api/shipmentWorkflowServices'
import type {
  TransferStageInput,
  UploadShipmentDocumentInput,
} from '../types/shipmentWorkflow.type'
import type { Shipment } from '../types/shipment.type'
import { getRequirementLabel } from '../utils/shipmentWorkflowLabels'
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
      const message =
        options?.getSuccessMessage?.(shipment) ?? t('تم نقل المرحلة بنجاح')
      toast.success(message)
    },
    onError: (error: unknown) => showMutationError(error, t('فشل نقل المرحلة')),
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

// ── Charges ───────────────────────────────────────────────────────────────────

export function useShipmentCharges(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.charges(shipmentId!),
    queryFn: () => shipmentChargeService.list(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
  })
}
