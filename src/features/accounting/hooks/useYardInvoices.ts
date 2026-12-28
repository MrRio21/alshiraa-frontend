import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { yardEntryKeys, yardExitKeys } from '@/lib/query-keys'
import { toast } from 'sonner'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { yardInvoicesService } from '../api/yardInvoicesService'
import { YARD_INVOICES_INDEX, YARD_INVOICES_STORE } from '../constants/permissions'
import type { YardInvoiceInput, YardInvoiceListParams } from '../types/yardInvoice.type'
import { invoiceKeys, toastUnlessFieldErrors } from './useClientInvoices'

const yardKeys = [...invoiceKeys.all, 'yards'] as const

export function useYardInvoices(params: YardInvoiceListParams) {
  const canView = useAuthStore((state) => state.hasPermission(YARD_INVOICES_INDEX))

  return useQuery({
    queryKey: [...yardKeys, 'list', params],
    queryFn: () => yardInvoicesService.list(params),
    enabled: canView,
    placeholderData: keepPreviousData,
  })
}

/** The user's yards and the accounts yards take money into. */
export function useYardInvoiceOptions() {
  return useQuery({ queryKey: [...yardKeys, 'options'], queryFn: yardInvoicesService.options })
}

export function useReadyYardExits(params: YardInvoiceListParams) {
  const canIssue = useAuthStore((state) => state.hasPermission(YARD_INVOICES_STORE))

  return useQuery({
    queryKey: [...yardKeys, 'ready', params],
    queryFn: () => yardInvoicesService.ready(params),
    enabled: canIssue,
    placeholderData: keepPreviousData,
  })
}

export function useBillableYardExits(clientId: number | null, yardId: number | null) {
  return useQuery({
    queryKey: [...yardKeys, 'billable', clientId, yardId],
    queryFn: () => yardInvoicesService.billable(clientId ?? 0, yardId ?? 0),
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
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
      // its exits are locked now
      void queryClient.invalidateQueries({ queryKey: yardEntryKeys.all })
      void queryClient.invalidateQueries({ queryKey: yardExitKeys.all })
      toast.success(t('تم إصدار الفاتورة'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر إصدار الفاتورة')),
  })
}
