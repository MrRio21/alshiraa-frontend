import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { carrierRateService, type CarrierRateKind } from '../api/carrierRateService'
import { carrierContractRateKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import type { PaginationParams } from '@/types/api.type'
import { t } from '@/i18n/t'

/** List + create/update/delete for one kind of carrier contract rate. */
export function useCarrierRates<TRate, TInput>(
  contractId: number,
  kind: CarrierRateKind,
  params?: PaginationParams
) {
  const service = carrierRateService<TRate, TInput>(kind)
  const queryClient = useQueryClient()
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: carrierContractRateKeys.all(contractId, kind) })
  const onError = (fallback: string) => (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    toast.error(
      fieldErrors
        ? (Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        : getErrorMessage(error, t(fallback))
    )
  }

  const list = useQuery({
    queryKey: carrierContractRateKeys.list(contractId, kind, params),
    queryFn: () => service.getAll(contractId, params),
    enabled: contractId > 0,
    placeholderData: keepPreviousData,
  })

  const create = useMutation({
    mutationFn: (data: TInput) => service.create(contractId, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إضافة السعر بنجاح'))
    },
    onError: onError('فشل إضافة السعر'),
  })

  const update = useMutation({
    mutationFn: ({ rateId, data }: { rateId: number; data: Partial<TInput> }) =>
      service.update(contractId, rateId, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تحديث السعر بنجاح'))
    },
    onError: onError('فشل تحديث السعر'),
  })

  const remove = useMutation({
    mutationFn: (rateId: number) => service.remove(contractId, rateId),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم حذف السعر بنجاح'))
    },
    onError: onError('فشل حذف السعر'),
  })

  return { list, create, update, remove }
}
