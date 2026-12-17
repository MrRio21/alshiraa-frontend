import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { paymentVouchersService } from '../api/paymentVouchersService'
import { PAYMENT_VOUCHERS_INDEX } from '../constants/permissions'
import type { PartyType } from '../types/serviceExpense.type'
import type { PaymentVoucherInput, PaymentVoucherListParams } from '../types/paymentVoucher.type'

const voucherKeys = {
  all: [...accountingKeys.all, 'payment-vouchers'] as const,
  list: (params: PaymentVoucherListParams) => [...voucherKeys.all, 'list', params] as const,
  detail: (id: number) => [...voucherKeys.all, 'detail', id] as const,
  types: () => [...voucherKeys.all, 'types'] as const,
  openInvoices: (partyType: PartyType, partyId: number, voucherId: number | null) => [...voucherKeys.all, 'open-invoices', partyType, partyId, voucherId] as const,
  driverStatement: (driverId: number, voucherId: number | null) => [...voucherKeys.all, 'driver-statement', driverId, voucherId] as const,
  parties: (type: string) => [...voucherKeys.all, 'parties', type] as const,
  payableAdvances: () => [...voucherKeys.all, 'payable-advances'] as const,
}

/** Vouchers of the user's types, newest first. */
export function usePaymentVouchers(params: PaymentVoucherListParams) {
  const canView = useAuthStore((state) => state.hasPermission(PAYMENT_VOUCHERS_INDEX))

  return useQuery({
    queryKey: voucherKeys.list(params),
    queryFn: () => paymentVouchersService.list(params),
    enabled: canView,
    placeholderData: keepPreviousData,
  })
}

/** The types the user may use (cached for the session). */
export function usePaymentVoucherTypes() {
  return useQuery({ queryKey: voucherKeys.types(), queryFn: paymentVouchersService.types, staleTime: 5 * 60 * 1000 })
}

export function usePaymentVoucher(id: number | null) {
  return useQuery({
    queryKey: voucherKeys.detail(id ?? 0),
    queryFn: () => paymentVouchersService.get(id ?? 0),
    enabled: (id ?? 0) > 0,
  })
}

/** The pay slip of a salary / driver settlement voucher (needs prices.view). */
export function usePaySlip(id: number | null, enabled = true) {
  return useQuery({
    queryKey: [...voucherKeys.detail(id ?? 0), 'slip'],
    queryFn: () => paymentVouchersService.slip(id ?? 0),
    enabled: enabled && (id ?? 0) > 0,
  })
}

export function useOpenInvoices(partyType: PartyType | null, partyId: number | null, voucherId: number | null) {
  return useQuery({
    queryKey: voucherKeys.openInvoices(partyType ?? 'carrier', partyId ?? 0, voucherId),
    queryFn: () => paymentVouchersService.openInvoices(partyType as PartyType, partyId as number, voucherId),
    enabled: partyType !== null && (partyId ?? 0) > 0,
  })
}

export function useDriverStatement(driverId: number | null, voucherId: number | null) {
  return useQuery({
    queryKey: voucherKeys.driverStatement(driverId ?? 0, voucherId),
    queryFn: () => paymentVouchersService.driverStatement(driverId as number, voucherId),
    enabled: (driverId ?? 0) > 0,
  })
}

export function useVoucherParties(type: 'salary' | 'driver', enabled = true) {
  return useQuery({
    queryKey: voucherKeys.parties(type),
    queryFn: () => paymentVouchersService.parties(type),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/** HR advance requests waiting for accounting. */
export function usePayableAdvances(enabled = true) {
  return useQuery({ queryKey: voucherKeys.payableAdvances(), queryFn: paymentVouchersService.payableAdvances, enabled })
}

function useInvalidateVouchers() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: voucherKeys.all })
    void queryClient.invalidateQueries({ queryKey: [...accountingKeys.all, 'purchase-invoices'] })
    void queryClient.invalidateQueries({ queryKey: ['employee-advances'] })
  }
}

function toastUnlessFieldErrors(error: unknown, fallback: string) {
  if (getValidationErrors(error)) return
  toast.error(getErrorMessage(error, fallback))
}

export function useSavePaymentVoucher() {
  const invalidate = useInvalidateVouchers()

  return useMutation({
    mutationFn: ({ id, data }: { id: number | null; data: PaymentVoucherInput }) =>
      id ? paymentVouchersService.update(id, data) : paymentVouchersService.add(data),
    onSuccess: (_voucher, { id }) => {
      invalidate()
      toast.success(id ? t('تم تعديل سند الصرف') : t('تم تسجيل سند الصرف'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر حفظ سند الصرف')),
  })
}

/** The general expense form's accounts. */
export function useGeneralExpenseAccounts() {
  return useQuery({
    queryKey: [...voucherKeys.all, 'expense-accounts'] as const,
    queryFn: () => paymentVouchersService.expenseAccounts(),
    staleTime: 5 * 60 * 1000,
  })
}

/** The party's payments with money on account (needs the payment type permission and prices). */
export function usePartyAdvances(partyType: PartyType | null, partyId: number | null, enabled = true) {
  return useQuery({
    queryKey: [...voucherKeys.all, 'advances', partyType, partyId] as const,
    queryFn: () => paymentVouchersService.advances(partyType as PartyType, partyId as number),
    enabled: enabled && partyType !== null && (partyId ?? 0) > 0,
  })
}

export function useAllocateAdvance() {
  const invalidate = useInvalidateVouchers()

  return useMutation({
    mutationFn: ({ voucherId, invoiceId, amount }: { voucherId: number; invoiceId: number; amount: number }) =>
      paymentVouchersService.allocate(voucherId, { purchase_invoice_id: invoiceId, amount }),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم خصم المبلغ من الدفعة المقدمة'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر خصم المبلغ من الدفعة المقدمة'))),
  })
}

export function useCancelPaymentVoucher() {
  const invalidate = useInvalidateVouchers()

  return useMutation({
    mutationFn: (id: number) => paymentVouchersService.cancel(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء سند الصرف'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء سند الصرف'))),
  })
}
