import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { countryService } from '../api/countryService'
import { countryKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CountryListParams, CreateCountryInput, UpdateCountryInput } from '../types/country.type'
import { t } from '@/i18n/t'

export function useCountries(params?: CountryListParams) {
  return useQuery({
    queryKey: countryKeys.list(params),
    queryFn: () => countryService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useCountry(id: number | undefined) {
  return useQuery({
    queryKey: countryKeys.detail(id!),
    queryFn: () => countryService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateCountry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateCountryInput) => countryService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: countryKeys.lists() })
      toast.success(t('تم إضافة الدولة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة الدولة')))
    },
  })
}

export function useUpdateCountry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateCountryInput }) =>
      countryService.update(id, data),
    onSuccess: (country) => {
      queryClient.invalidateQueries({ queryKey: countryKeys.lists() })
      queryClient.setQueryData(countryKeys.detail(country.id), country)
      toast.success(t('تم تحديث الدولة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث الدولة')))
    },
  })
}

export function useDeleteCountry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => countryService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: countryKeys.lists() })
      toast.success(t('تم حذف الدولة بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف الدولة')))
    },
  })
}
