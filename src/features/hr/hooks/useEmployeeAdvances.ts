import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/axios'
import { createQueryKeys } from '@/lib/genericCrudService'
import { createTransportHooks } from '@/features/transport/hooks/createTransportHooks'
import { t } from '@/i18n/t'
import { employeeAdvanceService } from '../api/employeeAdvanceService'
import type { EmployeeAdvance, EmployeeAdvanceInput, EmployeeAdvanceListParams } from '../types/employeeAdvance.types'

export const employeeAdvanceKeys = createQueryKeys('employee-advances')

const advanceHooks = createTransportHooks<EmployeeAdvance, EmployeeAdvanceInput, EmployeeAdvanceInput, EmployeeAdvanceListParams>({
  keys: employeeAdvanceKeys,
  service: employeeAdvanceService,
  supportsDelete: false,
  labels: {
    createSuccess: 'تم إرسال طلب السلفة للحسابات',
    updateSuccess: 'تم تعديل طلب السلفة',
    deleteSuccess: '',
    createError: 'فشل إرسال طلب السلفة',
    updateError: 'فشل تعديل طلب السلفة',
    deleteError: '',
  },
})

export const useEmployeeAdvances = advanceHooks.useList
export const useEmployeeAdvance = advanceHooks.useDetail
export const useCreateEmployeeAdvance = advanceHooks.useCreate
export const useUpdateEmployeeAdvance = advanceHooks.useUpdate

export function useEmployeeAdvanceDebt(employeeId: number | null, exceptId: number | null = null) {
  return useQuery({
    queryKey: [...employeeAdvanceKeys.all, 'debt', employeeId ?? 0, exceptId],
    queryFn: () => employeeAdvanceService.debt(employeeId as number, exceptId),
    enabled: (employeeId ?? 0) > 0,
  })
}

export function useAdvanceEmployeeOptions(enabled = true) {
  return useQuery({
    queryKey: [...employeeAdvanceKeys.all, 'employee-options'],
    queryFn: () => employeeAdvanceService.employeeOptions(),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCancelEmployeeAdvance() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => employeeAdvanceService.cancel(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: employeeAdvanceKeys.all })
      toast.success(t('تم إلغاء طلب السلفة'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذر إلغاء طلب السلفة'))),
  })
}
