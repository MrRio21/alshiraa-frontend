import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { employeeContractService } from '../api/hrServices'
import { employeeKeys, hrDriverKeys } from './useHr'
import type { EmployeeContractInput } from '../types/hr.types'

export const employeeContractKeys = {
  all: ['employee-contracts'] as const,
  list: (employeeId: number) => ['employee-contracts', 'employee', employeeId] as const,
  expiring: ['employee-contracts', 'expiring'] as const,
  expiringCount: ['employee-contracts', 'expiring', 'count'] as const,
}

export function useEmployeeContracts(employeeId: number, enabled = true) {
  return useQuery({
    queryKey: employeeContractKeys.list(employeeId),
    queryFn: () => employeeContractService.list(employeeId),
    enabled: enabled && employeeId > 0,
  })
}

/** Create (no contractId) or update a contract; refreshes the employee too (its salary comes from here). */
export function useSaveEmployeeContract(employeeId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ contractId, data }: { contractId?: number; data: EmployeeContractInput }) =>
      contractId ? employeeContractService.update(employeeId, contractId, data) : employeeContractService.create(employeeId, data),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: employeeContractKeys.all })
      queryClient.invalidateQueries({ queryKey: employeeKeys.all })
      queryClient.invalidateQueries({ queryKey: hrDriverKeys.all })
      toast.success(vars.contractId ? t('تم تعديل العقد') : t('تم إضافة العقد'))
    },
    onError: (error: unknown) => {
      if (getValidationErrors(error)) return
      toast.error(getErrorMessage(error, t('تعذر حفظ العقد')))
    },
  })
}

export function useDeleteEmployeeContract(employeeId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (contractId: number) => employeeContractService.remove(employeeId, contractId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: employeeContractKeys.all })
      queryClient.invalidateQueries({ queryKey: employeeKeys.all })
      queryClient.invalidateQueries({ queryKey: hrDriverKeys.all })
      toast.success(t('تم حذف العقد'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر حذف العقد'))),
  })
}

export function useExpiringContracts() {
  return useQuery({ queryKey: employeeContractKeys.expiring, queryFn: () => employeeContractService.expiring() })
}

/** Count behind the «جديد» badge; only fetched for users who may see contracts. */
export function useExpiringContractsCount() {
  const allowed = useAuthStore((s) => s.hasPermission('employee-contracts.index'))
  return useQuery({
    queryKey: employeeContractKeys.expiringCount,
    queryFn: () => employeeContractService.expiringCount(),
    enabled: allowed,
    staleTime: 5 * 60_000,
  })
}
