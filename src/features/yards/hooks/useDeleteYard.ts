import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardService } from '../api/yardService'
import { yardKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'

export function useDeleteYard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => yardService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: yardKeys.lists() })
      queryClient.removeQueries({ queryKey: yardKeys.detail(deletedId) })
      toast.success('تم حذف الساحة بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل في حذف الساحة'))
    },
  })
}
