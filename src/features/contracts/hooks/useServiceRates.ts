import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { serviceRateService } from '../api/serviceRateService'
import { contractServiceRateKeys, contractKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  CreateServiceRateInput,
  NestedRateListParams,
  UpdateServiceRateInput,
} from '../types/contract.type'
import { t } from '@/i18n/t'

export function useServiceRates(contractId: number | undefined, params?: NestedRateListParams) {
  return useQuery({
    queryKey: contractServiceRateKeys.list(contractId!, params),
    queryFn: () => serviceRateService.getAll(contractId!, params),
    enabled: !!contractId && contractId > 0,
    placeholderData: keepPreviousData,
  })
}

export function useCreateServiceRate(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateServiceRateInput) => serviceRateService.create(contractId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractServiceRateKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم إضافة سعر الخدمة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة سعر الخدمة')))
    },
  })
}

export function useUpdateServiceRate(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ rateId, data }: { rateId: number; data: UpdateServiceRateInput }) =>
      serviceRateService.update(contractId, rateId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractServiceRateKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم تحديث سعر الخدمة بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث سعر الخدمة')))
    },
  })
}

export function useDeleteServiceRate(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (rateId: number) => serviceRateService.remove(contractId, rateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractServiceRateKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم حذف سعر الخدمة بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف سعر الخدمة')))
    },
  })
}
