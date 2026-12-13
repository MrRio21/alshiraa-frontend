import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { zakatTaxService } from '../api/zakatTaxService'
import type { ZakatTaxInput } from '../types/zakatTax.type'

const zakatKeys = {
  all: [...accountingKeys.all, 'zakat-tax'] as const,
  due: () => [...accountingKeys.all, 'zakat-tax', 'due'] as const,
}

export function useZakatYears() {
  return useQuery({ queryKey: zakatKeys.all, queryFn: () => zakatTaxService.years() })
}

export function useZakatDue(enabled: boolean) {
  return useQuery({ queryKey: zakatKeys.due(), queryFn: () => zakatTaxService.due(), enabled })
}

function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function usePostZakatTax() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (input: ZakatTaxInput) => zakatTaxService.post(input),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تسجيل الزكاة وضريبة الدخل'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر التسجيل'))),
  })
}

export function useCancelZakatTax() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => zakatTaxService.cancel(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء التسجيل'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر الإلغاء'))),
  })
}
