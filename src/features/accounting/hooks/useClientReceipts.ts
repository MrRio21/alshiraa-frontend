import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { clientReceiptsService, yardReceiptsService } from '../api/clientReceiptsService'
import { RECEIPT_SIDES } from '../constants/documentSides'
import type { InvoiceSide } from '../constants/invoiceSides'
import type { ClientReceiptInput, ClientReceiptListParams } from '../types/clientReceipt.type'

/** `side` says whose receipts they are: transport's or the yards'. */
const receiptsService = (side: InvoiceSide) => (side === 'yards' ? yardReceiptsService : clientReceiptsService)

const receiptKeys = {
  all: [...accountingKeys.all, 'client-receipts'] as const,
  list: (params: ClientReceiptListParams, side: InvoiceSide) => [...receiptKeys.all, 'list', side, params] as const,
  detail: (id: number, side: InvoiceSide) => [...receiptKeys.all, 'detail', side, id] as const,
  open: (clientId: number, receiptId: number | null, side: InvoiceSide, yardId: number | null) => [...receiptKeys.all, 'open', side, yardId, clientId, receiptId] as const,
}

export function useClientReceipts(params: ClientReceiptListParams, side: InvoiceSide = 'transport', ready = true) {
  const canView = useAuthStore((state) => state.hasPermission(RECEIPT_SIDES[side].index))

  return useQuery({
    queryKey: receiptKeys.list(params, side),
    queryFn: () => receiptsService(side).list(params),
    enabled: canView && ready,
    placeholderData: keepPreviousData,
  })
}

export function useClientReceipt(id: number | null, side: InvoiceSide = 'transport') {
  return useQuery({
    queryKey: receiptKeys.detail(id ?? 0, side),
    queryFn: () => receiptsService(side).get(id ?? 0),
    enabled: (id ?? 0) > 0,
  })
}

/** The client's invoices still owed (to the one yard, for yards) and the deposit balance (the edited receipt's own amounts count as free). */
export function useOpenClientInvoices(clientId: number | null, receiptId: number | null, side: InvoiceSide = 'transport', yardId: number | null = null) {
  return useQuery({
    queryKey: receiptKeys.open(clientId ?? 0, receiptId, side, yardId),
    queryFn: () => receiptsService(side).openInvoices(clientId ?? 0, receiptId, yardId),
    enabled: (clientId ?? 0) > 0 && (side === 'transport' || (yardId ?? 0) > 0),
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

export function useSaveClientReceipt(id: number | null, side: InvoiceSide = 'transport') {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (data: ClientReceiptInput) => (id ? receiptsService(side).update(id, data) : receiptsService(side).add(data)),
    onSuccess: () => {
      invalidate()
      toast.success(id ? t('تم تعديل سند القبض') : t('تم تسجيل سند القبض'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر حفظ سند القبض')),
  })
}

export function useCancelClientReceipt(side: InvoiceSide = 'transport') {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (id: number) => receiptsService(side).cancel(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء سند القبض'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء سند القبض'))),
  })
}
