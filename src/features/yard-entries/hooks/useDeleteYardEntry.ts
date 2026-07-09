import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardEntryService } from '../api/yardEntryService'
import { yardEntryKeys, yardSlotKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'

export function useDeleteYardEntry() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id }: { id: number; yardId?: number }) =>
      yardEntryService.remove(id),
    onSuccess: (_void, { id: deletedId, yardId }) => {
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      queryClient.removeQueries({ queryKey: yardEntryKeys.detail(deletedId) })
      // If entry was InYard, slot reverts to Empty — invalidate slots
      if (yardId) {
        queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      }
      toast.success('تم حذف السجل بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل في حذف السجل'))
    },
  })
}
