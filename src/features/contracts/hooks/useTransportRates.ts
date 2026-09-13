import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { transportRateService } from '../api/transportRateService'
import { contractTransportRateKeys, contractKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  CreateTransportRateInput,
  NestedRateListParams,
  UpdateTransportRateInput,
} from '../types/contract.type'
import { t } from '@/i18n/t'

export function useTransportRates(contractId: number | undefined, params?: NestedRateListParams) {
  return useQuery({
    queryKey: contractTransportRateKeys.list(contractId!, params),
    queryFn: () => transportRateService.getAll(contractId!, params),
    enabled: !!contractId && contractId > 0,
    placeholderData: keepPreviousData,
  })
}

export function useCreateTransportRate(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateTransportRateInput) => transportRateService.create(contractId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractTransportRateKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم إضافة سعر النقل بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة سعر النقل')))
    },
  })
}

export function useUpdateTransportRate(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ rateId, data }: { rateId: number; data: UpdateTransportRateInput }) =>
      transportRateService.update(contractId, rateId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractTransportRateKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم تحديث سعر النقل بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث سعر النقل')))
    },
  })
}

export function useDeleteTransportRate(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (rateId: number) => transportRateService.remove(contractId, rateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractTransportRateKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم حذف سعر النقل بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف سعر النقل')))
    },
  })
}
