import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardSlotService } from '../api/yardSlotService'
import { yardSlotKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateYardSlotInput } from '../types/yardSlot.type'

export function useCreateYardSlot(yardId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateYardSlotInput) => yardSlotService.create(yardId, data),
    onSuccess: (newSlot) => {
      queryClient.invalidateQueries({ queryKey: yardSlotKeys.lists(yardId) })
      queryClient.setQueryData(yardSlotKeys.detail(yardId, newSlot.id), newSlot)
      toast.success('تم إضافة الموقع بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء حفظ الموقع'))
    },
  })
}
