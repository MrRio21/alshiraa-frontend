import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { manualEntriesService } from '../api/manualEntriesService'
import type { ManualEntryInput, ManualEntryListParams } from '../types/manualEntry.type'

const entryKeys = {
  list: (params: ManualEntryListParams) => [...accountingKeys.all, 'manual-entries', 'list', params] as const,
  one: (id: number) => [...accountingKeys.all, 'manual-entries', 'one', id] as const,
  accounts: [...accountingKeys.all, 'manual-entries', 'accounts'] as const,
}

export function useManualEntries(params: ManualEntryListParams) {
  return useQuery({ queryKey: entryKeys.list(params), queryFn: () => manualEntriesService.list(params) })
}

export function useManualEntry(id: number | null) {
  return useQuery({ queryKey: entryKeys.one(id ?? 0), queryFn: () => manualEntriesService.get(id as number), enabled: id !== null })
}

export function useManualEntryAccounts(enabled = true) {
  return useQuery({ queryKey: entryKeys.accounts, queryFn: () => manualEntriesService.accounts(), enabled })
}

/** An entry moves balances everywhere: refresh all accounting. */
function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function useAddManualEntry() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (data: ManualEntryInput) => manualEntriesService.add(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تسجيل القيد اليدوي'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر تسجيل القيد اليدوي'))),
  })
}

export function useCancelManualEntry() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => manualEntriesService.cancel(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء القيد اليدوي'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء القيد اليدوي'))),
  })
}
