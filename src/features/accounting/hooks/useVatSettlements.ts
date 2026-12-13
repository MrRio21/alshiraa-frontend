import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { vatSettlementsService } from '../api/vatSettlementsService'

const vatKeys = {
  all: [...accountingKeys.all, 'vat-settlements'] as const,
  period: (start: string, end: string) => [...vatKeys.all, 'period', start, end] as const,
  due: () => [...vatKeys.all, 'due'] as const,
}

export function useVatPeriods() {
  return useQuery({ queryKey: vatKeys.all, queryFn: () => vatSettlementsService.periods() })
}

export function useVatReturn(period: { start: string; end: string } | null) {
  return useQuery({
    queryKey: vatKeys.period(period?.start ?? '', period?.end ?? ''),
    queryFn: () => vatSettlementsService.period(period!.start, period!.end),
    enabled: period !== null,
  })
}

export function useVatDue(enabled: boolean) {
  return useQuery({ queryKey: vatKeys.due(), queryFn: () => vatSettlementsService.due(), enabled })
}

function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function useSettleVatPeriod() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (start: string) => vatSettlementsService.settle(start),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت تسوية الفترة الضريبية'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر تسوية الفترة'))),
  })
}

export function useCancelVatSettlement() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => vatSettlementsService.cancel(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء التسوية وفتح الفترة'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء التسوية'))),
  })
}
