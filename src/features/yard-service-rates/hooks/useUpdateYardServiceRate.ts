import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardServiceRateService } from '../api/yardServiceRateService'
import { yardServiceRateKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { UpdateYardServiceRateInput } from '../types/yardServiceRate.type'

export function useUpdateYardServiceRate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardServiceRateInput }) =>
      yardServiceRateService.update(id, data),
    onSuccess: (updatedRate) => {
      queryClient.invalidateQueries({ queryKey: yardServiceRateKeys.lists() })
      queryClient.setQueryData(yardServiceRateKeys.detail(updatedRate.id), updatedRate)
      toast.success('تم تحديث خدمة التسعير بنجاح')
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
