import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AxiosError } from 'axios'
import { shipmentContractPriceService } from '../api/shipmentContractPriceService'
import { shipmentKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { ApplyContractPriceInput } from '../types/shipment.type'
import { t } from '@/i18n/t'

export function useShipmentContractPrice(shipmentId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: shipmentKeys.contractPrice(shipmentId!),
    queryFn: () => shipmentContractPriceService.get(shipmentId!),
    enabled: !!shipmentId && shipmentId > 0 && enabled,
    retry: (count, error) => {
      if (error instanceof AxiosError && error.response?.status === 404) return false
      return count < 1
    },
  })
}

export function useApplyContractPrice(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: ApplyContractPriceInput) =>
      shipmentContractPriceService.apply(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.contractPrice(shipmentId) })
      toast.success(t('تم تطبيق سعر التخليص من العقد'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تطبيق سعر العقد')))
    },
  })
}
