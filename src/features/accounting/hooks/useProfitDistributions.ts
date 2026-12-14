import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { profitDistributionsService } from '../api/profitDistributionsService'
import type { ProfitDistributionInput, ProfitDistributionListParams } from '../types/profitDistribution.type'

const distributionKeys = {
  list: (params: ProfitDistributionListParams) => [...accountingKeys.all, 'profit-distributions', 'list', params] as const,
  summary: [...accountingKeys.all, 'profit-distributions', 'summary'] as const,
}

export function useProfitDistributions(params: ProfitDistributionListParams) {
  return useQuery({ queryKey: distributionKeys.list(params), queryFn: () => profitDistributionsService.list(params) })
}

/** Retained earnings available and every partner's balance (also used by the partner withdrawal voucher). */
export function usePartnersSummary(enabled = true) {
  return useQuery({ queryKey: distributionKeys.summary, queryFn: () => profitDistributionsService.summary(), enabled })
}

function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function useAddProfitDistribution() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (data: ProfitDistributionInput) => profitDistributionsService.add(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تسجيل توزيع الأرباح'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر تسجيل توزيع الأرباح'))),
  })
}

export function useCancelProfitDistribution() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => profitDistributionsService.cancel(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء توزيع الأرباح'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء توزيع الأرباح'))),
  })
}
