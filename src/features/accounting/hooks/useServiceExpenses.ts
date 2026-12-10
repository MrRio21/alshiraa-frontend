import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { serviceExpensesService } from '../api/serviceExpensesService'
import { shipmentServicesService } from '../api/shipmentServicesService'
import { SERVICE_EXPENSES_INDEX, SHIPMENT_SERVICES_INDEX } from '../constants/permissions'
import type { PartyType, PaymentVoucherInput, PurchaseInvoiceInput, ServiceExpenseListParams } from '../types/serviceExpense.type'
import type { AccountingServiceListParams } from '../types/shipmentService.type'

/** Services on every shipment, newest first. */
export function useAccountingServices(params: AccountingServiceListParams) {
  const canView = useAuthStore((state) => state.hasPermission(SHIPMENT_SERVICES_INDEX))

  return useQuery({
    queryKey: accountingKeys.serviceList(params),
    queryFn: () => shipmentServicesService.list(params),
    enabled: canView,
    placeholderData: keepPreviousData,
  })
}

/** Active expenses on every service, newest first. */
export function useAllServiceExpenses(params: ServiceExpenseListParams) {
  const canView = useAuthStore((state) => state.hasPermission(SERVICE_EXPENSES_INDEX))

  return useQuery({
    queryKey: [...accountingKeys.all, 'expense-list', params] as const,
    queryFn: () => serviceExpensesService.all(params),
    enabled: canView,
    placeholderData: keepPreviousData,
  })
}

export function useServiceExpenses(itemId: number | null) {
  const canView = useAuthStore((state) => state.hasPermission(SERVICE_EXPENSES_INDEX))

  return useQuery({
    queryKey: accountingKeys.expenses(itemId ?? 0),
    queryFn: () => serviceExpensesService.list(itemId ?? 0),
    enabled: canView && (itemId ?? 0) > 0,
  })
}

/** General suppliers or carriers for the invoice form (cached). */
export function useExpenseParties(type: PartyType, enabled = true) {
  return useQuery({
    queryKey: accountingKeys.parties(type),
    queryFn: () => serviceExpensesService.parties(type),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/** Purchase VAT rate for the invoice form (cached for the session). */
export function useExpenseTaxSettings(enabled = true) {
  return useQuery({
    queryKey: [...accountingKeys.all, 'expense-settings'],
    queryFn: serviceExpensesService.taxSettings,
    enabled,
    staleTime: Infinity,
  })
}

/** After any expense change: its list and every services list (totals / left amount). */
function useInvalidateExpenses(itemId: number) {
  const queryClient = useQueryClient()

  return () => {
    void queryClient.invalidateQueries({ queryKey: accountingKeys.expenses(itemId) })
    void queryClient.invalidateQueries({ queryKey: [...accountingKeys.all, 'services'] })
    void queryClient.invalidateQueries({ queryKey: [...accountingKeys.all, 'shipment'] })
    void queryClient.invalidateQueries({ queryKey: [...accountingKeys.all, 'expense-list'] })
  }
}

function toastUnlessFieldErrors(error: unknown, fallback: string) {
  if (getValidationErrors(error)) return
  toast.error(getErrorMessage(error, fallback))
}

export function useAddPurchaseInvoice(itemId: number) {
  const invalidate = useInvalidateExpenses(itemId)

  return useMutation({
    mutationFn: (data: PurchaseInvoiceInput) => serviceExpensesService.addInvoice(itemId, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إضافة فاتورة المشتريات'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذرت إضافة فاتورة المشتريات')),
  })
}

export function useAddPaymentVoucher(itemId: number) {
  const invalidate = useInvalidateExpenses(itemId)

  return useMutation({
    mutationFn: (data: PaymentVoucherInput) => serviceExpensesService.addVoucher(itemId, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إضافة سند الصرف'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذرت إضافة سند الصرف')),
  })
}

export function useUpdateServiceExpense(itemId: number) {
  const invalidate = useInvalidateExpenses(itemId)

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PurchaseInvoiceInput | PaymentVoucherInput }) =>
      serviceExpensesService.update(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل المصروف'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر تعديل المصروف')),
  })
}

export function useCancelServiceExpense(itemId: number) {
  const invalidate = useInvalidateExpenses(itemId)

  return useMutation({
    mutationFn: (id: number) => serviceExpensesService.cancel(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء المصروف'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء المصروف'))),
  })
}
