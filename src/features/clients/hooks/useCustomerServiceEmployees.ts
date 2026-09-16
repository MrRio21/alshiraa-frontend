import { useAuthStore } from '@/store/authStore'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useDepartments } from '@/features/departments/hooks/useDepartments'
import { useUsers } from '@/features/users/hooks/useUsers'
import { isCustomerServiceDepartment } from '../utils/clientFollowUp'
import { isUserActive } from '@/features/users/utils/userStatus'

export function useCustomerServiceEmployees(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true
  const canListDepartments = useAuthStore((state) => state.hasPermission('departments.index'))
  const canListUsers = useAuthStore((state) => state.hasPermission('users.index'))

  const departmentsQuery = useDepartments(
    { per_page: 200, status: 'active' },
    { enabled: enabled && canListDepartments }
  )
  const departments = getPaginatedItems(departmentsQuery.data)
  const departmentId = departments.find(isCustomerServiceDepartment)?.id
  const departmentsReady = !canListDepartments || !departmentsQuery.isLoading

  const usersQuery = useUsers(
    {
      user_type: 'employee',
      status: 'active',
      per_page: 200,
      ...(departmentId ? { department_id: departmentId } : {}),
    },
    {
      enabled: enabled && canListUsers && departmentsReady,
      skipGlobalErrorHandler: true,
    }
  )

  const users = getPaginatedItems(usersQuery.data).filter(isUserActive)
  const employees = departmentId
    ? users
    : users.filter((user) => isCustomerServiceDepartment(user.department))

  return {
    employees,
    isLoading: (canListDepartments && departmentsQuery.isLoading) || usersQuery.isLoading,
  }
}
