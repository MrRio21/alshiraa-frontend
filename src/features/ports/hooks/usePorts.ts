import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { portService } from '../api/portService'
import { portKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { PortListParams, CreatePortInput, UpdatePortInput } from '../types/port.type'
import { t } from '@/i18n/t'

export function usePorts(params?: PortListParams) {
  return useQuery({
    queryKey: portKeys.list(params),
    queryFn: () => portService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function usePort(id: number | undefined) {
  return useQuery({
    queryKey: portKeys.detail(id!),
    queryFn: () => portService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreatePort() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePortInput) => portService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portKeys.lists() })
      toast.success(t('تم إضافة الميناء بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        const [field, messages] = Object.entries(fieldErrors)[0] ?? []
        const raw = messages?.[0] ?? t('بيانات غير صالحة')
        const message =
          field === 'code' && /taken|unique|مستخدم|موجود/i.test(raw)
            ? t('هذا الكود مستخدم مسبقاً. اختر كوداً مختلفاً.')
            : raw
        toast.error(message)
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة الميناء')))
    },
  })
}

export function useUpdatePort() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdatePortInput }) =>
      portService.update(id, data),
    onSuccess: (port) => {
      queryClient.invalidateQueries({ queryKey: portKeys.lists() })
      queryClient.setQueryData(portKeys.detail(port.id), port)
      toast.success(t('تم تحديث الميناء بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث الميناء')))
    },
  })
}

export function useDeletePort() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => portService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portKeys.lists() })
      toast.success(t('تم حذف الميناء بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف الميناء')))
    },
  })
}
