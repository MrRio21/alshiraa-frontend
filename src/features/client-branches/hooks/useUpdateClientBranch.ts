import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { clientBranchService } from '../api/clientBranchService'
import { clientBranchKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { UpdateClientBranchInput } from '../types/clientBranch.type'
import { t } from '@/i18n/t'

export function useUpdateClientBranch() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateClientBranchInput }) =>
      clientBranchService.update(id, data),
    onSuccess: (updatedBranch) => {
      queryClient.invalidateQueries({ queryKey: clientBranchKeys.lists() })
      queryClient.setQueryData(clientBranchKeys.detail(updatedBranch.id), updatedBranch)
      toast.success(t('تم تحديث الفرع بنجاح'))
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
