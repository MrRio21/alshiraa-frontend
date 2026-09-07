import { useMemo } from 'react'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useAuthStore } from '@/store/authStore'
import { useRoles } from '@/features/roles/hooks/useRoles'
import { ACCESS_KNOWN_ROLES } from '../types/accessControl.type'

export function useAccessControlRoleOptions() {
  const canListRoles = useAuthStore((state) => state.hasPermission('roles.index'))
  const { data } = useRoles({ per_page: 200 }, { enabled: canListRoles })

  return useMemo(() => {
    const fromApi = getPaginatedItems(data).map((role) => role.name)
    return [...new Set([...ACCESS_KNOWN_ROLES, ...fromApi])]
  }, [data])
}
