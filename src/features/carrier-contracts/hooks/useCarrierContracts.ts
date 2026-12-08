import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { carrierContractService } from '../api/carrierContractService'
import { carrierContractKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  CarrierContractListParams,
  CreateCarrierContractInput,
  UpdateCarrierContractInput,
} from '../types/carrierContract.type'
import { t } from '@/i18n/t'

export function useCarrierContracts(params?: CarrierContractListParams) {
  return useQuery({
    queryKey: carrierContractKeys.list(params),
    queryFn: () => carrierContractService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useCarrierContract(id: number | undefined) {
  return useQuery({
    queryKey: carrierContractKeys.detail(id!),
    queryFn: () => carrierContractService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateCarrierContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateCarrierContractInput) => carrierContractService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: carrierContractKeys.lists() })
      toast.success(t('تم إنشاء عقد الناقل بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إنشاء العقد')))
    },
  })
}

export function useUpdateCarrierContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateCarrierContractInput }) =>
      carrierContractService.update(id, data),
    onSuccess: (contract) => {
      queryClient.invalidateQueries({ queryKey: carrierContractKeys.lists() })
      queryClient.setQueryData(carrierContractKeys.detail(contract.id), contract)
      toast.success(t('تم تحديث عقد الناقل بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث العقد')))
    },
  })
}

export function useDeleteCarrierContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => carrierContractService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: carrierContractKeys.lists() })
      toast.success(t('تم حذف عقد الناقل بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف العقد')))
    },
  })
}
