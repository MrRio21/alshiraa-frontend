import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { yardEntryKeys, yardExitKeys, yardSlotKeys } from '@/lib/query-keys'
import { toast } from 'sonner'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { yardInvoicesService } from '../api/yardInvoicesService'
import { YARD_INVOICES_INDEX, YARD_INVOICES_STORE } from '../constants/permissions'
import { useYardListFilter } from './useYardAccounting'
import type { YardInvoiceInput, YardInvoiceListParams } from '../types/yardInvoice.type'
import { invoiceKeys, toastUnlessFieldErrors } from './useClientInvoices'

const yardKeys = [...invoiceKeys.all, 'yards'] as const

export function useYardInvoices(params: YardInvoiceListParams, ready = true) {
  const canView = useAuthStore((state) => state.hasPermission(YARD_INVOICES_INDEX))

  return useQuery({
    queryKey: [...yardKeys, 'list', params],
    queryFn: () => yardInvoicesService.list(params),
    enabled: canView && ready,
    placeholderData: keepPreviousData,
  })
}

/** The user's yards and the accounts yards take money into. */
export function useYardInvoiceOptions() {
  return useQuery({ queryKey: [...yardKeys, 'options'], queryFn: yardInvoicesService.options })
}

/** The yard filter of the invoices and of the exits ready to invoice. */
export function useYardInvoicesFilter() {
  const { data, isLoading } = useYardInvoiceOptions()
  return useYardListFilter(data?.yards, isLoading)
}

export function useReadyYardExits(params: YardInvoiceListParams, ready = true) {
  const canIssue = useAuthStore((state) => state.hasPermission(YARD_INVOICES_STORE))

  return useQuery({
    queryKey: [...yardKeys, 'ready', params],
    queryFn: () => yardInvoicesService.ready(params),
    enabled: canIssue && ready,
    placeholderData: keepPreviousData,
  })
}

export function useBillableYardExits(clientId: number | null, yardId: number | null, customerIdNumber: string | null = null) {
  return useQuery({
    queryKey: [...yardKeys, 'billable', clientId, yardId, customerIdNumber],
    queryFn: () => yardInvoicesService.billable(clientId ?? 0, yardId ?? 0, customerIdNumber),
    enabled: Boolean(clientId && yardId),
  })
}

export function usePreviewYardInvoice() {
  return useMutation({
    mutationFn: (data: YardInvoiceInput) => yardInvoicesService.preview(data),
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر عرض المعاينة')),
  })
}

export function useIssueYardInvoice() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: YardInvoiceInput) => yardInvoicesService.issue(data),
    onSuccess: (_invoice, data) => {
      void queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
      // its exits are locked now
      void queryClient.invalidateQueries({ queryKey: yardEntryKeys.all })
      void queryClient.invalidateQueries({ queryKey: yardExitKeys.all })
      // and the map shows them ready to leave
      void queryClient.invalidateQueries({ queryKey: yardSlotKeys.all(data.yard_id) })
      toast.success(data.confirm_exit ? t('تم إصدار الفاتورة وتأكيد الخروج') : t('تم إصدار الفاتورة'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر إصدار الفاتورة')),
  })
}
