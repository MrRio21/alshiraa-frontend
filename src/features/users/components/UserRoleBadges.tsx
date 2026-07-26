import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  getRoleBadgeVariant,
  getRoleKey,
  getRoleName,
  normalizeUserRoleList,
} from '../utils/userRoles'
import type { UserRole } from '../types/user.types'

interface UserRoleBadgesProps {
  roles: UserRole[] | string[] | undefined
}

export function UserRoleBadges({ roles }: UserRoleBadgesProps) {
  const normalizedRoles = normalizeUserRoleList(roles)

  if (normalizedRoles.length === 0) {
    return <span className="text-slate-400 text-sm">—</span>
  }

  return (
    <div className="flex flex-wrap gap-1">
      {normalizedRoles.map((role, index) => {
        const name = getRoleName(role)
        return (
          <span key={getRoleKey(role, index)} dir="ltr">
            <StatusBadge variant={getRoleBadgeVariant(name)} label={name} />
          </span>
        )
      })}
    </div>
  )
}
