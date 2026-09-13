import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { cityService } from '../api/cityService'
import { cityKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CityListParams, CreateCityInput, UpdateCityInput } from '../types/city.type'
import { t } from '@/i18n/t'

export function useCities(params?: CityListParams, enabled = true) {
  return useQuery({
    queryKey: cityKeys.list(params),
    queryFn: () => cityService.getAll(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useCity(id: number | undefined) {
  return useQuery({
    queryKey: cityKeys.detail(id!),
    queryFn: () => cityService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateCity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateCityInput) => cityService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cityKeys.lists() })
      toast.success(t('تم إضافة المدينة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة المدينة')))
    },
  })
}

export function useUpdateCity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateCityInput }) =>
      cityService.update(id, data),
    onSuccess: (city) => {
      queryClient.invalidateQueries({ queryKey: cityKeys.lists() })
      queryClient.setQueryData(cityKeys.detail(city.id), city)
      toast.success(t('تم تحديث المدينة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث المدينة')))
    },
  })
}

export function useDeleteCity() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => cityService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cityKeys.lists() })
      toast.success(t('تم حذف المدينة بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف المدينة')))
    },
  })
}
