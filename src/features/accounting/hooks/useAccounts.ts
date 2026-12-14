import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountingKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { accountsService } from '../api/accountsService'
import { ACCOUNTS_INDEX } from '../constants/permissions'
import type { AccountCreateInput, AccountKind, AccountType, AccountUpdateInput, BankDetailsInput } from '../types/account.type'

export function useAccountsTree() {
  const canView = useAuthStore((state) => state.hasPermission(ACCOUNTS_INDEX))

  return useQuery({
    queryKey: accountingKeys.accounts(),
    queryFn: accountsService.tree,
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

  return () => void queryClient.invalidateQueries({ queryKey: accountingKeys.accounts() })
}

function toastUnlessFieldErrors(error: unknown, fallback: string) {
  if (getValidationErrors(error)) return
  toast.error(getErrorMessage(error, fallback))
}

export function useCreateAccount() {
  const invalidate = useInvalidateAccounts()

  return useMutation({
    mutationFn: (data: AccountCreateInput) => accountsService.create(data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تمت إضافة الحساب'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذرت إضافة الحساب')),
  })
}

export function useUpdateAccount() {
  const invalidate = useInvalidateAccounts()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: AccountUpdateInput }) => accountsService.update(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل الحساب'))
    },
    onError: (error: unknown) => toastUnlessFieldErrors(error, t('تعذر تعديل الحساب')),
  })
}

export function useDeleteAccount() {
  const invalidate = useInvalidateAccounts()

  return useMutation({
    mutationFn: (id: number) => accountsService.remove(id),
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
export function useSaveBankDetails() {
  const invalidate = useInvalidateAccounts()

  return useMutation({
    mutationFn: async ({ id, data, logo }: { id: number; data: BankDetailsInput | null; logo: File | 'remove' | null }) => {
      if (data) await accountsService.saveBank(id, data)
      if (logo === 'remove') await accountsService.removeBankLogo(id)
      else if (logo) await accountsService.uploadBankLogo(id, logo)
    },
    onSuccess: () => invalidate(),
    onError: (error: unknown) => {
      invalidate()
      toastUnlessFieldErrors(error, t('تعذر حفظ بيانات البنك'))
    },
  })
}

/** Object URL of a bank account's saved logo. */
export function useBankLogo(id: number | null, hasLogo: boolean) {
  return useQuery({
    queryKey: [...accountingKeys.accounts(), 'bank-logo', id],
    queryFn: async () => URL.createObjectURL(await accountsService.bankLogoBlob(id as number)),
    enabled: id !== null && hasLogo,
    staleTime: Infinity,
  })
}
