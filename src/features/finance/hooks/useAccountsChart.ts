import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { financeAccountKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { accountChartService } from '../api/accountChartService'
import { FINANCE_PERMISSIONS, EXTRA_SERVICE_PERMISSIONS } from '../constants/finance.constants'
import type {
  CreatePostingAccountPayload,
  PostingAccountKind,
} from '../types/financeAccount.type'
import { t } from '@/i18n/t'

export function useAccountsChart(enabled = true) {
  const canIndex = useAuthStore((state) =>
    state.hasPermission(FINANCE_PERMISSIONS.accountsChartIndex)
  )
  return useQuery({
    queryKey: financeAccountKeys.tree(),
    queryFn: () => accountChartService.tree(),
    enabled: enabled && canIndex,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

/** Cash/bank headers + children — permitted via payment-requests.update on backend. */
export function useCashBankAccounts(enabled = true) {
  const canPay = useAuthStore((state) =>
    state.hasPermission('payment-requests.update') ||
    state.hasPermission(FINANCE_PERMISSIONS.expensesStore) ||
    state.hasPermission(EXTRA_SERVICE_PERMISSIONS.expense) ||
    state.hasPermission('client-invoices.collect') ||
    state.hasPermission('carrier-payables.pay')
  )
  return useQuery({
    queryKey: financeAccountKeys.cashBank(),
    queryFn: () => accountChartService.cashBank({ skipGlobalErrorHandler: true }),
    enabled: enabled && canPay,
    staleTime: 60_000,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useCreatePostingAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      kind,
      payload,
    }: {
      kind: PostingAccountKind
      payload: CreatePostingAccountPayload
    }) =>
      kind === 'treasury'
        ? accountChartService.createTreasury(payload, { skipGlobalErrorHandler: true })
        : accountChartService.createBank(payload, { skipGlobalErrorHandler: true }),
    onSuccess: (account, variables) => {
      queryClient.invalidateQueries({ queryKey: financeAccountKeys.all })
      const label = variables.kind === 'treasury' ? t('خزينة') : t('حساب بنكي')
      toast.success(
        account.code ? `تم إنشاء ${label} ${account.code}` : `تم إنشاء ${label}`
      )
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لإضافة حساب في دليل الحسابات'))
        return
      }
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('تعذر إنشاء الحساب')))
    },
  })
}
