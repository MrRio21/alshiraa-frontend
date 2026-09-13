import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { toast } from 'sonner'
import { employeeAdvanceKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import type { PaginationParams } from '@/types/api.type'
import { employeeAdvanceService } from '../api/employeeAdvanceService'
import { FINANCE_PERMISSIONS } from '../constants/finance.constants'
import type {
  CreateEmployeeAdvancePayload,
  EmployeeAdvanceListParams,
  SettleEmployeeAdvancePayload,
} from '../types/employeeAdvance.type'
import { t } from '@/i18n/t'

export function useEmployeeAdvances(params?: EmployeeAdvanceListParams, enabled = true) {
  const canIndex = useAuthStore((state) =>
    state.hasPermission(FINANCE_PERMISSIONS.employeeAdvancesIndex)
  )
  return useQuery({
    queryKey: employeeAdvanceKeys.list(params as PaginationParams | undefined),
    queryFn: () => employeeAdvanceService.list(params, { skipGlobalErrorHandler: true }),
    enabled: enabled && canIndex,
    placeholderData: keepPreviousData,
    retry: (count, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) return false
      return count < 1
    },
  })
}

export function useCreateEmployeeAdvance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateEmployeeAdvancePayload) =>
      employeeAdvanceService.create(payload, { skipGlobalErrorHandler: true }),
    onSuccess: (advance) => {
      queryClient.invalidateQueries({ queryKey: employeeAdvanceKeys.all })
      toast.success(
        advance.advance_number
          ? `تم صرف العهدة ${advance.advance_number}`
          : t('تم صرف عهدة الموظف')
      )
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لصرف عهدة موظف'))
        return
      }
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('تعذر صرف العهدة')))
    },
  })
}

export function useSettleEmployeeAdvance() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number
      payload: SettleEmployeeAdvancePayload
    }) => employeeAdvanceService.settle(id, payload, { skipGlobalErrorHandler: true }),
    onSuccess: (advance) => {
      queryClient.invalidateQueries({ queryKey: employeeAdvanceKeys.all })
      queryClient.setQueryData(employeeAdvanceKeys.detail(advance.id), advance)
      toast.success(
        advance.advance_number
          ? `تم تسوية العهدة ${advance.advance_number}`
          : t('تم تسوية عهدة الموظف')
      )
    },
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        toast.error(t('ليس لديك صلاحية لتسوية عهدة موظف'))
        return
      }
      const fields = getValidationErrors(error)
      const firstField = fields ? Object.values(fields).flat()[0] : undefined
      toast.error(firstField || getErrorMessage(error, t('تعذر تسوية العهدة')))
    },
  })
}
