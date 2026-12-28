import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardContainerTypeKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import { yardContainerTypeService } from '../api/yardContainerTypeService'
import type { CreateYardContainerTypeInput } from '../types/yardContainerType.type'
import { t } from '@/i18n/t'

export function useYardContainerTypes(params?: PaginationParams) {
  return useQuery({
    queryKey: yardContainerTypeKeys.list(params),
    queryFn: () => yardContainerTypeService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

/** Active types, for the check-in form. */
export function useYardContainerTypeOptions() {
  return useQuery({
    queryKey: yardContainerTypeKeys.options,
    queryFn: () => yardContainerTypeService.options(),
    staleTime: 60_000,
  })
}

export function useSaveYardContainerType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: number; data: CreateYardContainerTypeInput }) =>
      id ? yardContainerTypeService.update(id, data) : yardContainerTypeService.create(data),
    onSuccess: (_type, { id }) => {
      queryClient.invalidateQueries({ queryKey: yardContainerTypeKeys.all })
      toast.success(id ? t('تم تحديث نوع الحاوية') : t('تمت إضافة نوع الحاوية'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      toast.error(
        fieldErrors
          ? (Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
          : getErrorMessage(error, t('حدث خطأ أثناء حفظ نوع الحاوية'))
      )
    },
  })
}

export function useDeleteYardContainerType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => yardContainerTypeService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: yardContainerTypeKeys.all })
      toast.success(t('تم حذف نوع الحاوية'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل في حذف نوع الحاوية')))
    },
  })
}
