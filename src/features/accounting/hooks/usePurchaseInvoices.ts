import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { purchaseInvoicesService } from '../api/purchaseInvoicesService'
import { PURCHASE_INVOICES_INDEX } from '../constants/permissions'
import type { BillableTripParams, PurchaseInvoiceDetailsInput, PurchaseInvoiceInput, PurchaseInvoiceListParams, PurchaseInvoiceNoteInput } from '../types/purchaseInvoice.type'
import type { PartyType } from '../types/serviceExpense.type'

const invoiceKeys = {
  all: [...accountingKeys.all, 'purchase-invoices'] as const,
  list: (params: PurchaseInvoiceListParams) => [...invoiceKeys.all, 'list', params] as const,
  detail: (id: number) => [...invoiceKeys.all, 'detail', id] as const,
  trips: (params: BillableTripParams) => [...invoiceKeys.all, 'billable-trips', params] as const,
  terms: (party: PartyType, partyId: number, date: string) => [...invoiceKeys.all, 'payment-terms', party, partyId, date] as const,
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

/** The suggested due-date terms for a credit invoice of this party on this date. */
export function usePurchasePaymentTerms(party: PartyType, partyId: number | null, date: string, enabled: boolean) {
  return useQuery({
    queryKey: invoiceKeys.terms(party, partyId ?? 0, date),
    queryFn: () => purchaseInvoicesService.paymentTerms({ party_type: party, party_id: partyId ?? 0, invoice_date: date }),
    enabled: enabled && (partyId ?? 0) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date),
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

export function useSavePurchaseInvoice() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: (data: PurchaseInvoiceInput) => purchaseInvoicesService.add(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تسجيل فاتورة المشتريات'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر حفظ فاتورة المشتريات')),
  })
}

export function useCancelPurchaseInvoice() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string | null }) => purchaseInvoicesService.cancel(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء فاتورة المشتريات'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء فاتورة المشتريات'))),
  })
}

export function useAddPurchaseInvoiceNote() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PurchaseInvoiceNoteInput }) => purchaseInvoicesService.addNote(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إصدار الإشعار'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر إصدار الإشعار')),
  })
}

export function useUpdatePurchaseInvoiceDetails() {
  const invalidate = useInvalidate()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PurchaseInvoiceDetailsInput }) => purchaseInvoicesService.updateDetails(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل بيانات الفاتورة'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر تعديل بيانات الفاتورة')),
  })
}
