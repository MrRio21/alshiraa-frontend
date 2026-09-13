import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardServiceRateService } from '../api/yardServiceRateService'
import { yardServiceRateKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  CreateYardServiceRateInput,
  UpdateYardServiceRateInput,
  YardServiceRateListParams,
} from '../types/yardServiceRate.type'
import { t } from '@/i18n/t'

export function useYardServiceRates(params?: YardServiceRateListParams, enabled = true) {
  return useQuery({
    queryKey: yardServiceRateKeys.list(params),
    queryFn: () => yardServiceRateService.getAll(params),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useYardServiceRate(id: number | undefined) {
  return useQuery({
    queryKey: yardServiceRateKeys.detail(id!),
    queryFn: () => yardServiceRateService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateYardServiceRate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateYardServiceRateInput) => yardServiceRateService.create(data),
    onSuccess: (newRate) => {
      queryClient.invalidateQueries({ queryKey: yardServiceRateKeys.lists() })
      queryClient.setQueryData(yardServiceRateKeys.detail(newRate.id), newRate)
      toast.success(t('تم إضافة خدمة التسعير بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء حفظ الخدمة')))
    },
  })
}

export function useUpdateYardServiceRate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardServiceRateInput }) =>
      yardServiceRateService.update(id, data),
    onSuccess: (updatedRate) => {
      queryClient.invalidateQueries({ queryKey: yardServiceRateKeys.lists() })
      queryClient.setQueryData(yardServiceRateKeys.detail(updatedRate.id), updatedRate)
      toast.success(t('تم تحديث خدمة التسعير بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء حفظ الخدمة')))
    },
  })
}

export function useDeleteYardServiceRate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => yardServiceRateService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: yardServiceRateKeys.lists() })
      queryClient.removeQueries({ queryKey: yardServiceRateKeys.detail(deletedId) })
      toast.success(t('تم حذف خدمة التسعير بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل في حذف الخدمة')))
    },
  })
}
