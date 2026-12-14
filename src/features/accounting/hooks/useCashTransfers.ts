import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { cashTransfersService } from '../api/cashTransfersService'
import type { CashTransferInput, CashTransferListParams } from '../types/cashTransfer.type'

const transferKeys = {
  all: [...accountingKeys.all, 'cash-transfers'] as const,
  list: (params: CashTransferListParams) => [...accountingKeys.all, 'cash-transfers', 'list', params] as const,
  accounts: [...accountingKeys.all, 'cash-transfers', 'accounts'] as const,
}

export function useCashTransfers(params: CashTransferListParams) {
  return useQuery({ queryKey: transferKeys.list(params), queryFn: () => cashTransfersService.list(params) })
}

export function useTransferAccounts(enabled = true) {
  return useQuery({ queryKey: transferKeys.accounts, queryFn: () => cashTransfersService.accounts(), enabled })
}

/** A transfer moves two balances: refresh all accounting. */
function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function useAddCashTransfer() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (data: CashTransferInput) => cashTransfersService.add(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تسجيل التحويل'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر تسجيل التحويل'))),
  })
}

export function useCancelCashTransfer() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => cashTransfersService.cancel(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء التحويل'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء التحويل'))),
  })
}
