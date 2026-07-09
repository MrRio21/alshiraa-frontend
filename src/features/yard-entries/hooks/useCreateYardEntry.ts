import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardEntryService } from '../api/yardEntryService'
import { yardEntryKeys, yardSlotKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateYardEntryInput } from '../types/yardEntry.type'

export function useCreateYardEntry() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateYardEntryInput) => yardEntryService.create(data),
    onSuccess: (newEntry) => {
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      queryClient.setQueryData(yardEntryKeys.detail(newEntry.id), newEntry)
      // Invalidate the slot's yard so the slot status refreshes
      if (newEntry.yardSlot?.yard_id) {
        queryClient.invalidateQueries({
          queryKey: yardSlotKeys.lists(newEntry.yardSlot.yard_id),
        })
      }
      toast.success('تم تسجيل الدخول بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء تسجيل الدخول'))
    },
  })
}
