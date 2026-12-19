import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { createTransportHooks } from '@/features/transport/hooks/createTransportHooks'
import { createQueryKeys } from '@/lib/genericCrudService'
import { employeeAccountService, employeeService, jobTitleService } from '../api/hrServices'
import type {
  Employee,
  EmployeeAccountInput,
  EmployeeInput,
  EmployeeListParams,
  JobTitle,
  JobTitleInput,
  JobTitleListParams,
} from '../types/hr.types'

export const jobTitleKeys = createQueryKeys('job-titles')
export const employeeKeys = createQueryKeys('employees')

const jobTitleHooks = createTransportHooks<JobTitle, JobTitleInput, JobTitleInput, JobTitleListParams>({
  keys: jobTitleKeys,
  service: jobTitleService,
  labels: {
    createSuccess: 'تم إضافة الصفة الوظيفية',
    updateSuccess: 'تم تحديث الصفة الوظيفية',
    deleteSuccess: 'تم حذف الصفة الوظيفية',
    createError: 'فشل إضافة الصفة الوظيفية',
    updateError: 'فشل تحديث الصفة الوظيفية',
    deleteError: 'فشل حذف الصفة الوظيفية',
  },
})

const employeeHooks = createTransportHooks<Employee, EmployeeInput, EmployeeInput, EmployeeListParams>({
  keys: employeeKeys,
  service: employeeService,
  labels: {
    createSuccess: 'تم إضافة الموظف',
    updateSuccess: 'تم تحديث بيانات الموظف',
    deleteSuccess: 'تم حذف الموظف',
    createError: 'فشل إضافة الموظف',
    updateError: 'فشل تحديث بيانات الموظف',
    deleteError: 'فشل حذف الموظف',
  },
})


export const useJobTitles = jobTitleHooks.useList
export const useJobTitle = jobTitleHooks.useDetail
export const useCreateJobTitle = jobTitleHooks.useCreate
export const useUpdateJobTitle = jobTitleHooks.useUpdate
export const useDeleteJobTitle = jobTitleHooks.useDelete!

export const useEmployees = employeeHooks.useList
export const useEmployee = employeeHooks.useDetail
export const useCreateEmployee = employeeHooks.useCreate
export const useUpdateEmployee = employeeHooks.useUpdate
export const useDeleteEmployee = employeeHooks.useDelete!


// ── Login accounts ───────────────────────────────────────────────────────────

export function useAccountCandidates(enabled = true) {
  return useQuery({
    queryKey: [...employeeKeys.all, 'account-candidates'],
    queryFn: () => employeeAccountService.candidates(),
    enabled,
  })
}

export function useLinkableUsers(enabled = true) {
  return useQuery({
    queryKey: [...employeeKeys.all, 'account-options'],
    queryFn: () => employeeAccountService.linkableUsers(),
    enabled,
  })
}

/** Creates a login account for an existing employee. */
export function useCreateEmployeeAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ employeeId, data }: { employeeId: number; data: EmployeeAccountInput }) =>
      employeeAccountService.create(employeeId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: employeeKeys.all })
      toast.success(t('تم إنشاء حساب الدخول وربطه بالموظف'))
    },
    onError: (error: unknown) => {
      if (getValidationErrors(error)) return
      toast.error(getErrorMessage(error, t('فشل إنشاء حساب الدخول')))
    },
  })
}

/** Links (userId) or unlinks (null) an existing account. */
export function useSetEmployeeAccountLink() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ employeeId, userId }: { employeeId: number; userId: number | null }) =>
      employeeService.update(employeeId, { user_id: userId }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: employeeKeys.all })
      toast.success(vars.userId ? t('تم ربط الحساب بالموظف') : t('تم إلغاء ربط الحساب'))
    },
    onError: (error: unknown) => {
      if (getValidationErrors(error)) return
      toast.error(getErrorMessage(error, t('فشل تحديث ربط الحساب')))
    },
  })
}
