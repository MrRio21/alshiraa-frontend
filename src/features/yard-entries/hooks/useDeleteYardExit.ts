import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardExitService } from '../api/yardExitService'
import { yardEntryKeys, yardExitKeys, yardSlotKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'

export function useDeleteYardExit(entryId: number, yardId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => yardExitService.remove(entryId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: yardExitKeys.detail(entryId) })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.detail(entryId) })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      if (yardId) {
        queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      }
      toast.success('تم إلغاء الخروج — السجل عاد إلى "داخل الساحة"')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل في إلغاء الخروج'))
    },
  })
}
