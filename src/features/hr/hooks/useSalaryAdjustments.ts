import { useQuery } from '@tanstack/react-query'
import { createQueryKeys } from '@/lib/genericCrudService'
import { createTransportHooks } from '@/features/transport/hooks/createTransportHooks'
import { salaryAdjustmentService } from '../api/salaryAdjustmentService'
import type { SalaryAdjustment, SalaryAdjustmentInput, SalaryAdjustmentListParams } from '../types/salaryAdjustment.types'

export const salaryAdjustmentKeys = createQueryKeys('salary-adjustments')

const hooks = createTransportHooks<SalaryAdjustment, SalaryAdjustmentInput, SalaryAdjustmentInput, SalaryAdjustmentListParams>({
  keys: salaryAdjustmentKeys,
  service: salaryAdjustmentService,
  labels: {
    createSuccess: 'تم تسجيل البند على المرتب',
    updateSuccess: 'تم تعديل البند',
    deleteSuccess: 'تم حذف البند',
    createError: 'فشل تسجيل البند',
    updateError: 'فشل تعديل البند',
    deleteError: 'فشل حذف البند',
  },
})

export const useSalaryAdjustments = hooks.useList
export const useCreateSalaryAdjustment = hooks.useCreate
export const useUpdateSalaryAdjustment = hooks.useUpdate
export const useDeleteSalaryAdjustment = hooks.useDelete as NonNullable<typeof hooks.useDelete>

export function useSalaryAdjustmentEmployeeOptions(enabled = true) {
  return useQuery({
    queryKey: [...salaryAdjustmentKeys.all, 'employee-options'],
    queryFn: () => salaryAdjustmentService.employeeOptions(),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}
