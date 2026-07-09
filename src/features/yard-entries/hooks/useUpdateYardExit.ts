import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardExitService } from '../api/yardExitService'
import { yardEntryKeys, yardExitKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { UpdateYardExitInput } from '../types/yardExit.type'

export function useUpdateYardExit(entryId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateYardExitInput) => yardExitService.update(entryId, data),
    onSuccess: (updatedExit) => {
      queryClient.setQueryData(yardExitKeys.detail(entryId), updatedExit)
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.detail(entryId) })
      toast.success('تم تحديث بيانات الخروج بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء تحديث بيانات الخروج'))
    },
  })
}
