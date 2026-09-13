import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { clientAdvanceKeys, clientLedgerKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import type { PaginationParams } from '@/types/api.type'
import { clientAdvanceService } from '../api/clientAdvanceService'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import type {
  ClientAdvanceListParams,
  CreateClientAdvancePayload,
} from '../types/clientAdvance.type'
import { t } from '@/i18n/t'

export function useClientAdvances(params?: ClientAdvanceListParams, enabled = true) {
  const canIndex = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.advancesIndex))
  return useQuery({
    queryKey: clientAdvanceKeys.list(params as PaginationParams | undefined),
    queryFn: () => clientAdvanceService.list(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useCreateClientAdvance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateClientAdvancePayload) =>
      clientAdvanceService.create(payload, { skipGlobalErrorHandler: true }),
    onSuccess: (advance) => {
      queryClient.invalidateQueries({ queryKey: clientAdvanceKeys.all })
      queryClient.invalidateQueries({ queryKey: clientLedgerKeys.all })
      toast.success(
        advance.advance_number
          ? `تم تسجيل الدفعة المقدمة ${advance.advance_number}`
          : t('تم تسجيل الدفعة المقدمة')
      )
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لتسجيل دفعة مقدمة'))
        return
      }
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('تعذر تسجيل الدفعة المقدمة')))
    },
  })
}
