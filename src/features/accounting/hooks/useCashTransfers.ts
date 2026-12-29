import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { cashTransfersService, sideTransfersService, yardTransfersService } from '../api/cashTransfersService'
import type { TransferScope } from '../constants/documentSides'
import type { InvoiceSide } from '../constants/invoiceSides'
import type { CashTransferInput, CashTransferListParams } from '../types/cashTransfer.type'

/** `side` says whose accounts the money moves between: transport's or the yards'. */
const transfersService = (side: InvoiceSide) => (side === 'yards' ? yardTransfersService : cashTransfersService)
const scopeService = (scope: TransferScope) => (scope === 'between' ? sideTransfersService : transfersService(scope))

const transferKeys = {
  all: [...accountingKeys.all, 'cash-transfers'] as const,
  list: (params: CashTransferListParams, side: InvoiceSide) => [...accountingKeys.all, 'cash-transfers', 'list', side, params] as const,
  accounts: (side: TransferScope) => [...accountingKeys.all, 'cash-transfers', 'accounts', side] as const,
}

export function useCashTransfers(params: CashTransferListParams, side: InvoiceSide = 'transport', ready = true) {
  return useQuery({ queryKey: transferKeys.list(params, side), queryFn: () => transfersService(side).list(params), enabled: ready })
}

export function useTransferAccounts(enabled = true, side: TransferScope = 'transport') {
  return useQuery({ queryKey: transferKeys.accounts(side), queryFn: () => scopeService(side).accounts(), enabled })
}

/** A transfer moves two balances: refresh all accounting. */
function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function useAddCashTransfer(side: TransferScope = 'transport') {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (data: CashTransferInput) => scopeService(side).add(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تسجيل التحويل'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر تسجيل التحويل'))),
  })
}

export function useCancelCashTransfer(side: TransferScope = 'transport') {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => scopeService(side).cancel(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء التحويل'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء التحويل'))),
  })
}
