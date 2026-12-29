import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { accountsService, chartService, type ChartOf } from '../api/accountsService'
import { ACCOUNTS_INDEX, YARD_ACCOUNTS_INDEX } from '../constants/permissions'
import type { AccountCreateInput, AccountKind, AccountType, AccountUpdateInput, BankDetailsInput } from '../types/account.type'

export function useAccountsTree(of: ChartOf = 'company') {
  const canView = useAuthStore((state) => state.hasPermission(of === 'yards' ? YARD_ACCOUNTS_INDEX : ACCOUNTS_INDEX))

  return useQuery({
    queryKey: accountingKeys.accountsTree(of),
    queryFn: () => chartService(of).tree(),
    enabled: canView,
  })
}

/** Active leaf accounts of the given kinds (cached; the chart changes rarely). */
export function useAccountOptions(kinds: AccountKind[], enabled = true, types?: AccountType[]) {
  return useQuery({
    queryKey: types?.length ? [...accountingKeys.accountOptions(kinds), types.join(',')] : accountingKeys.accountOptions(kinds),
    queryFn: () => accountsService.options(kinds, types),
    enabled: enabled && kinds.length > 0,
    staleTime: 5 * 60 * 1000,
  })
}

function useInvalidateAccounts() {
  const queryClient = useQueryClient()

  // the accounting screens list cash boxes, banks and expense accounts of their own
  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.all })
}

function toastUnlessFieldErrors(error: unknown, fallback: string) {
  if (getValidationErrors(error)) return
  toast.error(getErrorMessage(error, fallback))
}

export function useCreateAccount(of: ChartOf = 'company') {
  const invalidate = useInvalidateAccounts()

  return useMutation({
    mutationFn: (data: AccountCreateInput) => chartService(of).create(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إضافة الحساب'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذرت إضافة الحساب')),
  })
}

export function useUpdateAccount(of: ChartOf = 'company') {
  const invalidate = useInvalidateAccounts()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AccountUpdateInput }) => chartService(of).update(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل الحساب'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر تعديل الحساب')),
  })
}

export function useDeleteAccount(of: ChartOf = 'company') {
  const invalidate = useInvalidateAccounts()

  return useMutation({
    mutationFn: (id: number) => chartService(of).remove(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم حذف الحساب'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر حذف الحساب'))),
  })
}

/**
 * Bank details after the account is saved: IBAN and the rest, then the logo
 * (a file to upload, or 'remove'). Field errors are left to the form.
 */
export function useSaveBankDetails(of: ChartOf = 'company') {
  const invalidate = useInvalidateAccounts()

  return useMutation({
    mutationFn: async ({ id, data, logo }: { id: number; data: BankDetailsInput | null; logo: File | 'remove' | null }) => {
      if (data) await chartService(of).saveBank(id, data)
      if (logo === 'remove') await chartService(of).removeBankLogo(id)
      else if (logo) await chartService(of).uploadBankLogo(id, logo)
    },
    onSuccess: () => invalidate(),
    onError: (error: unknown) => {
      invalidate()
      toastUnlessFieldErrors(error, t('تعذر حفظ بيانات البنك'))
    },
  })
}

/** Object URL of a bank account's saved logo. */
export function useBankLogo(id: number | null, hasLogo: boolean, of: ChartOf = 'company') {
  return useQuery({
    queryKey: [...accountingKeys.accounts(), 'bank-logo', id],
    queryFn: async () => URL.createObjectURL(await chartService(of).bankLogoBlob(id as number)),
    enabled: id !== null && hasLogo,
    staleTime: Infinity,
  })
}
