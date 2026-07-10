import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardServiceRateService } from '../api/yardServiceRateService'
import { yardServiceRateKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'

export function useDeleteYardServiceRate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => yardServiceRateService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: yardServiceRateKeys.lists() })
      queryClient.removeQueries({ queryKey: yardServiceRateKeys.detail(deletedId) })
      toast.success('تم حذف خدمة التسعير بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل في حذف الخدمة'))
    },
  })
}
