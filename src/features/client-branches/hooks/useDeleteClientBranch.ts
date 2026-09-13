import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { clientBranchService } from '../api/clientBranchService'
import { clientBranchKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'

export function useDeleteClientBranch() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => clientBranchService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: clientBranchKeys.lists() })
      queryClient.removeQueries({ queryKey: clientBranchKeys.detail(deletedId) })
      toast.success(t('تم حذف الفرع بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل في حذف الفرع')))
    },
  })
}
