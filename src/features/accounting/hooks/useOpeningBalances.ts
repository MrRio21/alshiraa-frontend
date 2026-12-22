import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { openingBalancesService } from '../api/openingBalancesService'
import type { OpeningAccountInput, OpeningCancelKind, OpeningItemInput } from '../types/openingBalance.type'

const openingKeys = {
  all: [...accountingKeys.all, 'opening-balances'] as const,
}

export function useOpeningBalances() {
  return useQuery({ queryKey: openingKeys.all, queryFn: () => openingBalancesService.overview() })
}

export function useOpeningPartyOptions(enabled: boolean) {
  return useQuery({
    queryKey: [...openingKeys.all, 'party-options'],
    queryFn: () => openingBalancesService.partyOptions(),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/** Balances move receivables, payables and deposits everywhere: refresh all accounting. */
function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function useSaveOpeningAccounts() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (accounts: OpeningAccountInput[]) => openingBalancesService.saveAccounts(accounts),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم حفظ أرصدة الحسابات'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر حفظ الأرصدة'))),
  })
}

export function useAddOpeningItem() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (data: OpeningItemInput) => openingBalancesService.add(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تسجيل الرصيد الافتتاحي'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر تسجيل الرصيد'))),
  })
}

export function useCancelOpeningItem() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ kind, id }: { kind: OpeningCancelKind; id: number }) => openingBalancesService.cancel(kind, id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء الرصيد الافتتاحي'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر الإلغاء'))),
  })
}
