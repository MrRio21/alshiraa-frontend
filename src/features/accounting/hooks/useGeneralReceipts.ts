import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { generalReceiptsService } from '../api/generalReceiptsService'
import type { GeneralReceiptInput, GeneralReceiptListParams } from '../types/generalReceipt.type'

const receiptKeys = {
  list: (params: GeneralReceiptListParams) => [...accountingKeys.all, 'general-receipts', 'list', params] as const,
  options: [...accountingKeys.all, 'general-receipts', 'options'] as const,
}

export function useGeneralReceipts(params: GeneralReceiptListParams) {
  return useQuery({ queryKey: receiptKeys.list(params), queryFn: () => generalReceiptsService.list(params) })
}

export function useGeneralReceiptOptions(enabled = true) {
  return useQuery({ queryKey: receiptKeys.options, queryFn: () => generalReceiptsService.options(), enabled })
}

/** A receipt moves a treasury balance (and maybe VAT): refresh all accounting. */
function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

export function useAddGeneralReceipt() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (data: GeneralReceiptInput) => generalReceiptsService.add(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تسجيل سند القبض'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر تسجيل سند القبض'))),
  })
}

export function useCancelGeneralReceipt() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => generalReceiptsService.cancel(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء سند القبض'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء سند القبض'))),
  })
}
