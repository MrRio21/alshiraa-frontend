import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { purchaseInvoicesService } from '../api/purchaseInvoicesService'
import { PURCHASE_INVOICES_INDEX } from '../constants/permissions'
import type { BillableTripParams, PurchaseInvoiceInput, PurchaseInvoiceListParams } from '../types/purchaseInvoice.type'

const invoiceKeys = {
  all: [...accountingKeys.all, 'purchase-invoices'] as const,
  list: (params: PurchaseInvoiceListParams) => [...invoiceKeys.all, 'list', params] as const,
  detail: (id: number) => [...invoiceKeys.all, 'detail', id] as const,
  trips: (params: BillableTripParams) => [...invoiceKeys.all, 'billable-trips', params] as const,
}

export function usePurchaseInvoices(params: PurchaseInvoiceListParams) {
  const canView = useAuthStore((state) => state.hasPermission(PURCHASE_INVOICES_INDEX))

  return useQuery({
    queryKey: invoiceKeys.list(params),
    queryFn: () => purchaseInvoicesService.list(params),
    enabled: canView,
    placeholderData: keepPreviousData,
  })
}

export function usePurchaseInvoice(id: number | null) {
  return useQuery({
    queryKey: invoiceKeys.detail(id ?? 0),
    queryFn: () => purchaseInvoicesService.get(id ?? 0),
    enabled: (id ?? 0) > 0,
  })
}

/** The carrier's unbilled trips (picker; loaded when the dialog opens). */
export function useBillableTrips(params: BillableTripParams, enabled: boolean) {
  return useQuery({
    queryKey: invoiceKeys.trips(params),
    queryFn: () => purchaseInvoicesService.billableTrips(params),
    enabled: enabled && params.carrier_id > 0,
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

export function useSavePurchaseInvoice(id: number | null) {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (data: PurchaseInvoiceInput) => (id ? purchaseInvoicesService.update(id, data) : purchaseInvoicesService.add(data)),
    onSuccess: () => {
      invalidate()
      toast.success(id ? t('تم تعديل فاتورة المشتريات') : t('تم تسجيل فاتورة المشتريات'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر حفظ فاتورة المشتريات')),
  })
}

export function useCancelPurchaseInvoice() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (id: number) => purchaseInvoicesService.cancel(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء فاتورة المشتريات'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء فاتورة المشتريات'))),
  })
}
