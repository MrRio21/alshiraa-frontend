import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardExitService } from '../api/yardExitService'
import { yardEntryKeys, yardExitKeys, yardSlotKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import type { CreateYardExitInput } from '../types/yardExit.type'

export function useCreateYardExit(entryId: number, yardId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateYardExitInput) => yardExitService.create(entryId, data),
    onSuccess: (newExit) => {
      queryClient.invalidateQueries({ queryKey: yardExitKeys.lists() })
      queryClient.setQueryData(yardExitKeys.detail(entryId), newExit)
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.detail(entryId) })
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      if (yardId) {
        queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      }
      toast.success('تم تسجيل الخروج بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء تسجيل الخروج'))
    },
  })
}
