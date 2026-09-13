import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { clientBranchService } from '../api/clientBranchService'
import { clientBranchKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateClientBranchInput } from '../types/clientBranch.type'
import { t } from '@/i18n/t'

export function useCreateClientBranch() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateClientBranchInput) => clientBranchService.create(data),
    onSuccess: (newBranch) => {
      queryClient.invalidateQueries({ queryKey: clientBranchKeys.lists() })
      queryClient.setQueryData(clientBranchKeys.detail(newBranch.id), newBranch)
      toast.success(t('تم إضافة الفرع بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء حفظ الفرع')))
    },
  })
}
