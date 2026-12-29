import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { clientDepositsService, yardDepositsService } from '../api/clientDepositsService'
import { DEPOSIT_SIDES } from '../constants/documentSides'
import type { InvoiceSide } from '../constants/invoiceSides'
import type { ClientDepositInput, ClientDepositListParams, ClientDepositType } from '../types/clientDeposit.type'

/** `side` says who holds the deposit: transport or the yards. */
const depositsService = (side: InvoiceSide) => (side === 'yards' ? yardDepositsService : clientDepositsService)

const depositKeys = {
  all: [...accountingKeys.all, 'client-deposits'] as const,
  list: (params: ClientDepositListParams, side: InvoiceSide) => [...depositKeys.all, 'list', side, params] as const,
  detail: (id: number) => [...depositKeys.all, 'detail', id] as const,
  balance: (clientId: number, side: InvoiceSide, yardId: number | null) => [...depositKeys.all, 'balance', side, yardId, clientId] as const,
}

/** Receipts and refunds, newest first. */
export function useClientDeposits(params: ClientDepositListParams, side: InvoiceSide = 'transport', ready = true) {
  const canView = useAuthStore((state) => state.hasPermission(DEPOSIT_SIDES[side].index))

  return useQuery({
    queryKey: depositKeys.list(params, side),
    queryFn: () => depositsService(side).list(params),
    enabled: canView && ready,
    placeholderData: keepPreviousData,
  })
}

export function useClientDeposit(id: number | null) {
  return useQuery({
    queryKey: depositKeys.detail(id ?? 0),
    queryFn: () => clientDepositsService.get(id ?? 0),
    enabled: (id ?? 0) > 0,
  })
}

/** The client's deposit balance (receipts − refunds), in one yard for yards. */
export function useClientDepositBalance(clientId: number | null, side: InvoiceSide = 'transport', yardId: number | null = null) {
  return useQuery({
    queryKey: depositKeys.balance(clientId ?? 0, side, yardId),
    queryFn: () => depositsService(side).balance(clientId ?? 0, yardId),
    enabled: (clientId ?? 0) > 0 && (side === 'transport' || (yardId ?? 0) > 0),
  })
}

/** A deposit also changes what receipts and yard invoices may be paid from: refresh all accounting. */
function useInvalidateDeposits() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

function toastUnlessFieldErrors(error: unknown, fallback: string) {
  if (getValidationErrors(error)) return
  toast.error(getErrorMessage(error, fallback))
}

export function useAddClientDeposit(type: ClientDepositType, side: InvoiceSide = 'transport') {
  const invalidate = useInvalidateDeposits()

  return useMutation({
    mutationFn: (data: ClientDepositInput) => depositsService(side).add(type, data),
    onSuccess: () => {
      invalidate()
      toast.success(type === 'receipt' ? t('تم تسجيل سند القبض') : t('تم تسجيل رد الأمانة'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر حفظ السند')),
  })
}

export function useUpdateClientDeposit(side: InvoiceSide = 'transport') {
  const invalidate = useInvalidateDeposits()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ClientDepositInput }) => depositsService(side).update(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل السند'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر تعديل السند')),
  })
}

export function useCancelClientDeposit(side: InvoiceSide = 'transport') {
  const invalidate = useInvalidateDeposits()

  return useMutation({
    mutationFn: (id: number) => depositsService(side).cancel(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء السند'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء السند'))),
  })
}
