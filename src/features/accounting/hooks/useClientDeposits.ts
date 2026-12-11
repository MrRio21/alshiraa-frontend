import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { clientDepositsService } from '../api/clientDepositsService'
import { CLIENT_DEPOSITS_INDEX } from '../constants/permissions'
import type { ClientDepositInput, ClientDepositListParams, ClientDepositType } from '../types/clientDeposit.type'

const depositKeys = {
  all: [...accountingKeys.all, 'client-deposits'] as const,
  list: (params: ClientDepositListParams) => [...depositKeys.all, 'list', params] as const,
  detail: (id: number) => [...depositKeys.all, 'detail', id] as const,
  balance: (clientId: number) => [...depositKeys.all, 'balance', clientId] as const,
}

/** Receipts and refunds, newest first. */
export function useClientDeposits(params: ClientDepositListParams) {
  const canView = useAuthStore((state) => state.hasPermission(CLIENT_DEPOSITS_INDEX))

  return useQuery({
    queryKey: depositKeys.list(params),
    queryFn: () => clientDepositsService.list(params),
    enabled: canView,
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

/** The client's deposit balance (receipts − refunds). */
export function useClientDepositBalance(clientId: number | null) {
  return useQuery({
    queryKey: depositKeys.balance(clientId ?? 0),
    queryFn: () => clientDepositsService.balance(clientId ?? 0),
    enabled: (clientId ?? 0) > 0,
  })
}

function useInvalidateDeposits() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: depositKeys.all })
}

function toastUnlessFieldErrors(error: unknown, fallback: string) {
  if (getValidationErrors(error)) return
  toast.error(getErrorMessage(error, fallback))
}

export function useAddClientDeposit(type: ClientDepositType) {
  const invalidate = useInvalidateDeposits()

  return useMutation({
    mutationFn: (data: ClientDepositInput) => clientDepositsService.add(type, data),
    onSuccess: () => {
      invalidate()
      toast.success(type === 'receipt' ? t('تم تسجيل سند القبض') : t('تم تسجيل رد الأمانة'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر حفظ السند')),
  })
}

export function useUpdateClientDeposit() {
  const invalidate = useInvalidateDeposits()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ClientDepositInput }) => clientDepositsService.update(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل السند'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر تعديل السند')),
  })
}

export function useCancelClientDeposit() {
  const invalidate = useInvalidateDeposits()

  return useMutation({
    mutationFn: (id: number) => clientDepositsService.cancel(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء السند'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء السند'))),
  })
}
