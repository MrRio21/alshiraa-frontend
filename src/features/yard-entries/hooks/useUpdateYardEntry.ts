import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardEntryService } from '../api/yardEntryService'
import { yardEntryKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { UpdateYardEntryInput } from '../types/yardEntry.type'

export function useUpdateYardEntry() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardEntryInput }) =>
      yardEntryService.update(id, data),
    onSuccess: (updatedEntry) => {
      queryClient.invalidateQueries({ queryKey: yardEntryKeys.lists() })
      queryClient.setQueryData(yardEntryKeys.detail(updatedEntry.id), updatedEntry)
      toast.success('تم تحديث السجل بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء تحديث السجل'))
    },
  })
}
