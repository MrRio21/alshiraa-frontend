import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { yardService } from '../api/yardService'
import { yardKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateYardInput, UpdateYardInput, YardListParams } from '../types/yard.type'
import { t } from '@/i18n/t'

export function useYards(params?: YardListParams, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: yardKeys.list(params),
    queryFn: () => yardService.getAll(params),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  })
}

export function useYard(id: number | undefined) {
  return useQuery({
    queryKey: yardKeys.detail(id!),
    queryFn: () => yardService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateYard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateYardInput) => yardService.create(data),
    onSuccess: (newYard) => {
      queryClient.invalidateQueries({ queryKey: yardKeys.lists() })
      queryClient.setQueryData(yardKeys.detail(newYard.id), newYard)
      toast.success(t('تم إضافة الساحة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('حدث خطأ أثناء حفظ الساحة')))
    },
  })
}

export function useUpdateYard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateYardInput }) =>
      yardService.update(id, data),
    onSuccess: (yard) => {
      queryClient.invalidateQueries({ queryKey: yardKeys.lists() })
      queryClient.setQueryData(yardKeys.detail(yard.id), yard)
      toast.success(t('تم تحديث الساحة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث الساحة')))
    },
  })
}

export function useDeleteYard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => yardService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: yardKeys.lists() })
      toast.success(t('تم حذف الساحة بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف الساحة')))
    },
  })
}
