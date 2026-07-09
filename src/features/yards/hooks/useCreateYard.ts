import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardService } from '../api/yardService'
import { yardKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateYardInput } from '../types/yard.type'

export function useCreateYard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateYardInput) => yardService.create(data),
    onSuccess: (newYard) => {
      queryClient.invalidateQueries({ queryKey: yardKeys.lists() })
      queryClient.setQueryData(yardKeys.detail(newYard.id), newYard)
      toast.success('تم إضافة الساحة بنجاح')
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
