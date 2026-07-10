import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardServiceRateService } from '../api/yardServiceRateService'
import { yardServiceRateKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateYardServiceRateInput } from '../types/yardServiceRate.type'

export function useCreateYardServiceRate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateYardServiceRateInput) => yardServiceRateService.create(data),
    onSuccess: (newRate) => {
      queryClient.invalidateQueries({ queryKey: yardServiceRateKeys.lists() })
      queryClient.setQueryData(yardServiceRateKeys.detail(newRate.id), newRate)
      toast.success('تم إضافة خدمة التسعير بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء حفظ الخدمة'))
    },
  })
}
