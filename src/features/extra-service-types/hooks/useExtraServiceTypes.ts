import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { extraServiceTypeService } from '../api/extraServiceTypeService'
import { extraServiceTypeKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  CreateExtraServiceTypeInput,
  ExtraServiceTypeListParams,
  UpdateExtraServiceTypeInput,
} from '../types/extraServiceType.type'
import { t } from '@/i18n/t'

export function useExtraServiceTypes(params?: ExtraServiceTypeListParams, enabled = true) {
  return useQuery({
    queryKey: extraServiceTypeKeys.list(params),
    queryFn: () => extraServiceTypeService.getAll(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useExtraServiceType(id: number | undefined) {
  return useQuery({
    queryKey: extraServiceTypeKeys.detail(id!),
    queryFn: () => extraServiceTypeService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateExtraServiceType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateExtraServiceTypeInput) => extraServiceTypeService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: extraServiceTypeKeys.lists() })
      toast.success(t('تم إضافة نوع الخدمة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة نوع الخدمة')))
    },
  })
}

export function useUpdateExtraServiceType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateExtraServiceTypeInput }) =>
      extraServiceTypeService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: extraServiceTypeKeys.lists() })
      queryClient.setQueryData(extraServiceTypeKeys.detail(record.id), record)
      toast.success(t('تم تحديث نوع الخدمة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث نوع الخدمة')))
    },
  })
}

export function useDeleteExtraServiceType() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => extraServiceTypeService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: extraServiceTypeKeys.lists() })
      toast.success(t('تم حذف نوع الخدمة بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف نوع الخدمة')))
    },
  })
}
