import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { clientInvoicesService } from '../api/clientInvoicesService'
import { CLIENT_INVOICES_INDEX, CLIENT_INVOICES_STORE } from '../constants/permissions'
import type { ClientInvoiceInput, ClientInvoiceListParams, ClientInvoiceNoteInput, ReadyToInvoiceParams } from '../types/clientInvoice.type'

const invoiceKeys = {
  all: [...accountingKeys.all, 'client-invoices'] as const,
  list: (params: ClientInvoiceListParams) => [...invoiceKeys.all, 'list', params] as const,
  detail: (id: number) => [...invoiceKeys.all, 'detail', id] as const,
  shipments: (clientId: number) => [...invoiceKeys.all, 'shipments', clientId] as const,
  billable: (shipmentId: number) => [...invoiceKeys.all, 'billable', shipmentId] as const,
  ready: (params: ReadyToInvoiceParams) => [...invoiceKeys.all, 'ready', params] as const,
}

export function useClientInvoices(params: ClientInvoiceListParams) {
  const canView = useAuthStore((state) => state.hasPermission(CLIENT_INVOICES_INDEX))

  return useQuery({
    queryKey: invoiceKeys.list(params),
    queryFn: () => clientInvoicesService.list(params),
    enabled: canView,
    placeholderData: keepPreviousData,
  })
}

export function useClientInvoice(id: number | null) {
  return useQuery({
    queryKey: invoiceKeys.detail(id ?? 0),
    queryFn: () => clientInvoicesService.get(id ?? 0),
    enabled: (id ?? 0) > 0,
  })
}

/** The client's shipments with trips or services not yet invoiced. */
export function useShipmentsToInvoice(clientId: number | null) {
  return useQuery({
    queryKey: invoiceKeys.shipments(clientId ?? 0),
    queryFn: () => clientInvoicesService.shipments(clientId ?? 0),
    enabled: (clientId ?? 0) > 0,
  })
}

/** Every client's shipments ready to invoice (needs client-invoices.store). */
export function useReadyToInvoice(params: ReadyToInvoiceParams, enabled = true) {
  const canIssue = useAuthStore((state) => state.hasPermission(CLIENT_INVOICES_STORE))

  return useQuery({
    queryKey: invoiceKeys.ready(params),
    queryFn: () => clientInvoicesService.ready(params),
    enabled: enabled && canIssue,
    placeholderData: keepPreviousData,
  })
}

export function useBillableClientItems(shipmentId: number | null) {
  return useQuery({
    queryKey: invoiceKeys.billable(shipmentId ?? 0),
    queryFn: () => clientInvoicesService.billable(shipmentId ?? 0),
    enabled: (shipmentId ?? 0) > 0,
  })
}

function useInvalidate() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
}

function toastUnlessFieldErrors(error: unknown, fallback: string) {
  if (getValidationErrors(error)) return
  toast.error(getErrorMessage(error, fallback))
}

export function usePreviewClientInvoice() {
  return useMutation({
    mutationFn: (data: ClientInvoiceInput) => clientInvoicesService.preview(data),
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر عرض المعاينة')),
  })
}

export function useIssueClientInvoice() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (data: ClientInvoiceInput) => clientInvoicesService.issue(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إصدار الفاتورة'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر إصدار الفاتورة')),
  })
}

export function useCancelClientInvoice() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string | null }) => clientInvoicesService.cancel(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء الفاتورة وإصدار إشعار التخفيض'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء الفاتورة'))),
  })
}

export function useAddClientInvoiceNote() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ClientInvoiceNoteInput }) => clientInvoicesService.addNote(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إصدار الإشعار'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر إصدار الإشعار')),
  })
}

export function useUpdateClientInvoiceDueDate() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: ({ id, dueDate }: { id: number; dueDate: string }) => clientInvoicesService.updateDueDate(id, dueDate),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل بيانات الفاتورة'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر تعديل بيانات الفاتورة')),
  })
}
