import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { yearCloseService } from '../api/yearCloseService'

const yearKeys = {
  all: [...accountingKeys.all, 'year-close'] as const,
  preview: (year: number) => [...accountingKeys.all, 'year-close', 'preview', year] as const,
}

export function useYearCloseYears() {
  return useQuery({ queryKey: yearKeys.all, queryFn: () => yearCloseService.years() })
}

export function useYearClosePreview(year: number | null) {
  return useQuery({ queryKey: yearKeys.preview(year ?? 0), queryFn: () => yearCloseService.preview(year as number), enabled: year !== null })
}

function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function useCloseYear() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (year: number) => yearCloseService.close(year),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إقفال السنة'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إقفال السنة'))),
  })
}

export function useReopenYear() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => yearCloseService.reopen(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إعادة فتح السنة'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذرت إعادة الفتح'))),
  })
}
