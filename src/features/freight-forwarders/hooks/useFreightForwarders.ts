import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { freightForwarderService } from '../api/freightForwarderService'
import { freightForwarderKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  FreightForwarderListParams,
  CreateFreightForwarderInput,
  UpdateFreightForwarderInput,
} from '../types/freightForwarder.type'
import { t } from '@/i18n/t'

export function useFreightForwarders(params?: FreightForwarderListParams) {
  return useQuery({
    queryKey: freightForwarderKeys.list(params),
    queryFn: () => freightForwarderService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useFreightForwarder(id: number | undefined) {
  return useQuery({
    queryKey: freightForwarderKeys.detail(id!),
    queryFn: () => freightForwarderService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateFreightForwarder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateFreightForwarderInput) => freightForwarderService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: freightForwarderKeys.lists() })
      toast.success(t('تم إضافة وكيل الشحن بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة وكيل الشحن')))
    },
  })
}

export function useUpdateFreightForwarder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateFreightForwarderInput }) =>
      freightForwarderService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: freightForwarderKeys.lists() })
      queryClient.setQueryData(freightForwarderKeys.detail(record.id), record)
      toast.success(t('تم تحديث وكيل الشحن بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث وكيل الشحن')))
    },
  })
}

export function useDeleteFreightForwarder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => freightForwarderService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: freightForwarderKeys.lists() })
      toast.success(t('تم حذف وكيل الشحن بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف وكيل الشحن')))
    },
  })
}
