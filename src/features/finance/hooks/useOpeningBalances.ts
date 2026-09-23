import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { openingBalanceKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { openingBalanceService } from '../api/openingBalanceService'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import type { StoreOpeningBalancePayload } from '../types/openingBalance.type'
import { t } from '@/i18n/t'

const noRetry403 = (count: number, error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 403) return false
  return count < 1
}

export function useOpeningBalances(enabled = true) {
  const can = useAuthStore((state) =>
    state.hasPermission(FINANCE_PERMISSIONS.openingBalancesIndex)
  )
  return useQuery({
    queryKey: openingBalanceKeys.list(),
    queryFn: () => openingBalanceService.list(),
    enabled: enabled && can,
    retry: noRetry403,
  })
}

export function useStoreOpeningBalance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: StoreOpeningBalancePayload) => openingBalanceService.store(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: openingBalanceKeys.all })
      toast.success(t('تم تسجيل الرصيد الافتتاحي'))
    },
    onError: (error) => {
      const validation = getValidationErrors(error)
      if (validation) {
        const first = Object.values(validation)[0]?.[0]
        toast.error(first || t('تعذر تسجيل الرصيد الافتتاحي'))
        return
      }
      toast.error(getErrorMessage(error) || t('تعذر تسجيل الرصيد الافتتاحي'))
    },
  })
}
