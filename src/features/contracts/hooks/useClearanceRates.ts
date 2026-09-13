import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { clearanceRateService } from '../api/clearanceRateService'
import { contractClearanceRateKeys, contractKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  CreateClearanceRateInput,
  NestedRateListParams,
  UpdateClearanceRateInput,
} from '../types/contract.type'
import { t } from '@/i18n/t'

export function useClearanceRates(contractId: number | undefined, params?: NestedRateListParams) {
  return useQuery({
    queryKey: contractClearanceRateKeys.list(contractId!, params),
    queryFn: () => clearanceRateService.getAll(contractId!, params),
    enabled: !!contractId && contractId > 0,
    placeholderData: keepPreviousData,
  })
}

export function useCreateClearanceRate(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateClearanceRateInput) => clearanceRateService.create(contractId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractClearanceRateKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم إضافة سعر التخليص بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة سعر التخليص')))
    },
  })
}

export function useUpdateClearanceRate(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ rateId, data }: { rateId: number; data: UpdateClearanceRateInput }) =>
      clearanceRateService.update(contractId, rateId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractClearanceRateKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم تحديث سعر التخليص بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث سعر التخليص')))
    },
  })
}

export function useDeleteClearanceRate(contractId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (rateId: number) => clearanceRateService.remove(contractId, rateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractClearanceRateKeys.lists(contractId) })
      queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) })
      toast.success(t('تم حذف سعر التخليص بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف سعر التخليص')))
    },
  })
}
