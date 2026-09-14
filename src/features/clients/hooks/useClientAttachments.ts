import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { clientAttachmentKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { clientAttachmentService } from '../api/clientAttachmentService'
import type { UploadClientAttachmentInput } from '../types/clientAttachment.type'
import { isHttpErrorStatus } from '../utils/clientAttachments'
import { t } from '@/i18n/t'

export function useClientAttachments(
  clientId: number | undefined,
  options?: {
    enabled?: boolean
    shipmentId?: number
    skipGlobalErrorHandler?: boolean
  }
) {
  const enabled = (options?.enabled ?? true) && !!clientId && clientId > 0

  return useQuery({
    queryKey: clientAttachmentKeys.list(clientId ?? 0, {
      shipmentId: options?.shipmentId,
    }),
    queryFn: () =>
      clientAttachmentService.getAll(clientId!, {
        skipGlobalErrorHandler: options?.skipGlobalErrorHandler,
        shipmentId: options?.shipmentId,
      }),
    enabled,
    placeholderData: keepPreviousData,
    retry: (failureCount, error) => {
      if (isHttpErrorStatus(error, 403) || isHttpErrorStatus(error, 404)) return false
      return failureCount < 1
    },
  })
}

export function useUploadClientAttachment(clientId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UploadClientAttachmentInput) =>
      clientAttachmentService.upload(clientId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clientAttachmentKeys.lists(clientId) })
      toast.success(t('تم رفع المرفق بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل رفع المرفق')))
    },
  })
}

export function useDeleteClientAttachment(clientId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (attachmentId: number) => clientAttachmentService.remove(clientId, attachmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: clientAttachmentKeys.lists(clientId) })
      toast.success(t('تم حذف المرفق بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف المرفق')))
    },
  })
}
