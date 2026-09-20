import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { brokerService } from '../api/brokerService'
import { brokerKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { BrokerListParams, CreateBrokerInput, UpdateBrokerInput } from '../types/broker.type'
import { t } from '@/i18n/t'

export function useBrokers(params?: BrokerListParams) {
  return useQuery({
    queryKey: brokerKeys.list(params),
    queryFn: () => brokerService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useBroker(id: number | undefined) {
  return useQuery({
    queryKey: brokerKeys.detail(id!),
    queryFn: () => brokerService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateBroker() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateBrokerInput) => brokerService.create(data),
    onSuccess: (broker) => {
      queryClient.invalidateQueries({ queryKey: brokerKeys.lists() })
      queryClient.setQueryData(brokerKeys.detail(broker.id), broker)
      toast.success(t('تم إضافة الوسيط بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة الوسيط')))
    },
  })
}

export function useUpdateBroker() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateBrokerInput }) =>
      brokerService.update(id, data),
    onSuccess: (broker) => {
      queryClient.invalidateQueries({ queryKey: brokerKeys.lists() })
      queryClient.setQueryData(brokerKeys.detail(broker.id), broker)
      toast.success(t('تم تحديث الوسيط بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث الوسيط')))
    },
  })
}

export function useDeleteBroker() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => brokerService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: brokerKeys.lists() })
      toast.success(t('تم حذف الوسيط بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف الوسيط')))
    },
  })
}
