import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardSlotService } from '../api/yardSlotService'
import { yardSlotKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { UpdateYardSlotInput } from '../types/yardSlot.type'

export function useUpdateYardSlot(yardId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardSlotInput }) =>
      yardSlotService.update(yardId, id, data),
    onSuccess: (updatedSlot) => {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      queryClient.setQueryData(yardSlotKeys.detail(yardId, updatedSlot.id), updatedSlot)
      toast.success('تم تحديث الموقع بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء تحديث الموقع'))
    },
  })
}
