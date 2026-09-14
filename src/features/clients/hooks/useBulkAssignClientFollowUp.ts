import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { clientService } from '../api/clientService'
import { clientKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { BulkAssignClientFollowUpInput } from '../types/client.type'
import { t } from '@/i18n/t'

export function useBulkAssignClientFollowUp() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: BulkAssignClientFollowUpInput) => clientService.bulkAssignFollowUp(data),
    onSuccess: (result, variables) => {
      queryClient.invalidateQueries({ queryKey: clientKeys.lists() })
      queryClient.invalidateQueries({ queryKey: clientKeys.details() })
      const unassigned = variables.default_follow_up_user_id == null
      const count = result.updated_count
      if (count != null) {
        toast.success(
          unassigned
            ? t('تم إلغاء تعيين مسؤول المتابعة لـ {{count}} عميل', { count })
            : t('تم تحديث مسؤول المتابعة لـ {{count}} عميل', { count })
        )
        return
      }
      toast.success(
        unassigned
          ? t('تم إلغاء تعيين مسؤول المتابعة')
          : t('تم تحديث مسؤول المتابعة للعملاء المحددين')
      )
    },
    onError: (error: unknown, variables) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      const unassigned = variables.default_follow_up_user_id == null
      toast.error(
        getErrorMessage(
          error,
          unassigned ? t('فشل إلغاء تعيين مسؤول المتابعة') : t('فشل تعيين مسؤول المتابعة')
        )
      )
    },
  })
}
