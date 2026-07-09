import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardService } from '../api/yardService'
import { yardKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { UpdateYardInput } from '../types/yard.type'

export function useUpdateYard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardInput }) =>
      yardService.update(id, data),
    onSuccess: (updatedYard) => {
      queryClient.invalidateQueries({ queryKey: yardKeys.lists() })
      queryClient.setQueryData(yardKeys.detail(updatedYard.id), updatedYard)
      toast.success('تم تحديث الساحة بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء حفظ الساحة'))
    },
  })
}
