import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { clientReceiptsService } from '../api/clientReceiptsService'
import { CLIENT_RECEIPTS_INDEX } from '../constants/permissions'
import type { ClientReceiptInput, ClientReceiptListParams } from '../types/clientReceipt.type'

const receiptKeys = {
  all: [...accountingKeys.all, 'client-receipts'] as const,
  list: (params: ClientReceiptListParams) => [...receiptKeys.all, 'list', params] as const,
  detail: (id: number) => [...receiptKeys.all, 'detail', id] as const,
  open: (clientId: number, receiptId: number | null) => [...receiptKeys.all, 'open', clientId, receiptId] as const,
}

export function useClientReceipts(params: ClientReceiptListParams) {
  const canView = useAuthStore((state) => state.hasPermission(CLIENT_RECEIPTS_INDEX))

  return useQuery({
    queryKey: receiptKeys.list(params),
    queryFn: () => clientReceiptsService.list(params),
    enabled: canView,
    placeholderData: keepPreviousData,
  })
}

export function useClientReceipt(id: number | null) {
  return useQuery({
    queryKey: receiptKeys.detail(id ?? 0),
    queryFn: () => clientReceiptsService.get(id ?? 0),
    enabled: (id ?? 0) > 0,
  })
}

/** The client's invoices still owed and the deposit balance (the edited receipt's own amounts count as free). */
export function useOpenClientInvoices(clientId: number | null, receiptId: number | null) {
  return useQuery({
    queryKey: receiptKeys.open(clientId ?? 0, receiptId),
    queryFn: () => clientReceiptsService.openInvoices(clientId ?? 0, receiptId),
    enabled: (clientId ?? 0) > 0,
  })
}

/** Receipts change invoices (collected) and deposits (balance): refresh all accounting data. */
function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

function toastUnlessFieldErrors(error: unknown, fallback: string) {
  if (getValidationErrors(error)) return
  toast.error(getErrorMessage(error, fallback))
}

export function useSaveClientReceipt(id: number | null) {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (data: ClientReceiptInput) => (id ? clientReceiptsService.update(id, data) : clientReceiptsService.add(data)),
    onSuccess: () => {
      invalidate()
      toast.success(id ? t('تم تعديل سند القبض') : t('تم تسجيل سند القبض'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر حفظ سند القبض')),
  })
}

export function useCancelClientReceipt() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (id: number) => clientReceiptsService.cancel(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء سند القبض'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء سند القبض'))),
  })
}
