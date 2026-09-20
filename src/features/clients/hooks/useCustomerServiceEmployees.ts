import { useAuthStore } from '@/store/authStore'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useResourceOptions } from '@/lib/resourceOptions'
import { useDepartments } from '@/features/departments/hooks/useDepartments'
import { isCustomerServiceDepartment } from '../utils/clientFollowUp'

export function useCustomerServiceEmployees(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true
  const canListDepartments = useAuthStore((state) => state.hasPermission('departments.index'))

  const departmentsQuery = useDepartments(
    { per_page: 200, status: 'active' },
    { enabled: enabled && canListDepartments }
  )
  const departments = getPaginatedItems(departmentsQuery.data)
  const departmentId = departments.find(isCustomerServiceDepartment)?.id
  const departmentsReady = !canListDepartments || !departmentsQuery.isLoading

  const usersQuery = useResourceOptions(
    'users',
    {
      user_type: 'employee',
      ...(departmentId ? { department_id: departmentId } : {}),
    },
    {
      enabled: enabled && departmentsReady,
      skipGlobalErrorHandler: true,
    }
  )

  return {
    employees: usersQuery.data ?? [],
    isLoading: (canListDepartments && departmentsQuery.isLoading) || usersQuery.isLoading,
  }
}
