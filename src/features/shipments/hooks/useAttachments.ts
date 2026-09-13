import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { attachmentsApi } from '../api/attachments.api'
import { shipmentKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import type { CreateAttachmentInput } from '../types/shipment.type'
import { t } from '@/i18n/t'

export function useAttachments(shipmentId: number | undefined) {
  return useQuery({
    queryKey: shipmentKeys.attachments(shipmentId!),
    queryFn: () => attachmentsApi.getAll(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0,
  })
}

export function useUploadAttachment(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateAttachmentInput) => attachmentsApi.upload(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.attachments(shipmentId) })
      toast.success(t('تم رفع المرفق بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل رفع المرفق')))
    },
  })
}

export function useDeleteAttachment(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (attachmentId: number) => attachmentsApi.remove(attachmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.attachments(shipmentId) })
      toast.success(t('تم حذف المرفق بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف المرفق')))
    },
  })
}
