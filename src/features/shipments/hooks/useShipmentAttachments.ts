import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { shipmentAttachmentsApi } from '../api/shipmentAttachments.api'
import { attachmentsApi } from '../api/attachments.api'
import { shipmentAttachmentKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  CreateShipmentAttachmentInput,
  UpdateShipmentAttachmentInput,
  CreateFileAttachmentInput,
} from '../types/shipment.type'
import { t } from '@/i18n/t'

export function useShipmentAttachments(shipmentId: number | undefined) {
  return useQuery({
    queryKey: shipmentAttachmentKeys.lists(shipmentId),
    queryFn: () => shipmentAttachmentsApi.getAll(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0,
    refetchOnMount: 'always',
  })
}

export function useCreateShipmentAttachment(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateShipmentAttachmentInput) =>
      shipmentAttachmentsApi.create(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentAttachmentKeys.lists(shipmentId) })
      toast.success(t('تم إضافة المرفق بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة المرفق')))
    },
  })
}

export function useUpdateShipmentAttachment(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateShipmentAttachmentInput }) =>
      shipmentAttachmentsApi.update(shipmentId, id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentAttachmentKeys.lists(shipmentId) })
      toast.success(t('تم تحديث المرفق بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث المرفق')))
    },
  })
}

export function useDeleteShipmentAttachment(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => shipmentAttachmentsApi.remove(shipmentId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentAttachmentKeys.lists(shipmentId) })
      toast.success(t('تم حذف المرفق بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف المرفق')))
    },
  })
}

export function useUploadShipmentFile(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Omit<CreateFileAttachmentInput, 'model_type' | 'model_id'>) =>
      attachmentsApi.upload({
        model_type: 'Shipment',
        model_id: shipmentId,
        file: input.file,
        document_type: input.document_type,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentAttachmentKeys.lists(shipmentId) })
      toast.success(t('تم رفع الملف بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل رفع الملف')))
    },
  })
}
