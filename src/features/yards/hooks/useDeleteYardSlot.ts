import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardSlotService } from '../api/yardSlotService'
import { yardSlotKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'

export function useDeleteYardSlot(yardId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => yardSlotService.remove(yardId, id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      queryClient.removeQueries({ queryKey: yardSlotKeys.detail(yardId, deletedId) })
      toast.success('تم حذف الموقع بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل في حذف الموقع'))
    },
  })
}
