import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { serviceCatalogService } from '../api/serviceCatalogService'
import { serviceKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  CreateServiceInput,
  ServiceListParams,
  UpdateServiceInput,
} from '../types/service.type'
import { t } from '@/i18n/t'

export function useServices(params?: ServiceListParams, enabled = true) {
  return useQuery({
    queryKey: serviceKeys.list(params),
    queryFn: () => serviceCatalogService.getAll(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useService(id: number | undefined) {
  return useQuery({
    queryKey: serviceKeys.detail(id!),
    queryFn: () => serviceCatalogService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateService() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateServiceInput) => serviceCatalogService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() })
      toast.success(t('تم إضافة الخدمة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة الخدمة')))
    },
  })
}

export function useUpdateService() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateServiceInput }) =>
      serviceCatalogService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() })
      queryClient.setQueryData(serviceKeys.detail(record.id), record)
      toast.success(t('تم تحديث الخدمة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث الخدمة')))
    },
  })
}

export function useDeleteService() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => serviceCatalogService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() })
      toast.success(t('تم حذف الخدمة بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف الخدمة')))
    },
  })
}
