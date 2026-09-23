import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { carrierPayableKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import type { PaginationParams } from '@/types/api.type'
import { CARRIER_PAYABLE_PERMISSIONS } from '../constants/clientInvoice.constants'
import { carrierPayableService } from '../api/carrierPayableService'
import type { CarrierPayableListParams, PayCarrierPayablePayload } from '../types/carrierPayable.type'
import { t } from '@/i18n/t'

function toastPayError(error: unknown, fallback: string) {
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    toast.error(t('ليس لديك صلاحية لسداد ذمة الناقل'))
    return
  }
  const fields = getValidationErrors(error)
  const firstField = fields ? Object.values(fields).flat()[0] : undefined
  toast.error(firstField || getErrorMessage(error, fallback))
}

export function useCarrierPayables(params?: CarrierPayableListParams, enabled = true) {
  const canIndex = useAuthStore((state) => state.hasPermission(CARRIER_PAYABLE_PERMISSIONS.index))
  return useQuery({
    queryKey: carrierPayableKeys.list(params as PaginationParams | undefined),
    queryFn: () => carrierPayableService.list(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useCarrierPayable(carrierId: number | null, enabled = true) {
  const canShow = useAuthStore((state) =>
    state.hasPermission(CARRIER_PAYABLE_PERMISSIONS.show) ||
    state.hasPermission(CARRIER_PAYABLE_PERMISSIONS.index)
  )
  return useQuery({
    queryKey: carrierPayableKeys.detail(carrierId ?? 0),
    queryFn: () => carrierPayableService.show(carrierId as number, { skipGlobalErrorHandler: true }),
    enabled: enabled && canShow && carrierId != null && carrierId > 0,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function usePayCarrierPayable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      carrierId,
      payload,
    }: {
      carrierId: number
      payload: PayCarrierPayablePayload
    }) => carrierPayableService.pay(carrierId, payload, { skipGlobalErrorHandler: true }),
    onSuccess: (detail) => {
      queryClient.invalidateQueries({ queryKey: carrierPayableKeys.all })
      queryClient.setQueryData(carrierPayableKeys.detail(detail.id), detail)
      toast.success(t('تم سداد ذمة الناقل'))
    },
    onError: (error: unknown) => toastPayError(error, t('تعذر سداد ذمة الناقل')),
  })
}
