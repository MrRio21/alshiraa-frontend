import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, ShieldCheck, ShieldAlert, Info } from 'lucide-react'
import { useRoles } from '@/features/roles/hooks/useRoles'
import { isSystemRole } from '@/features/roles/types/role.types'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useSyncUserRoles } from '../hooks/useUsers'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import {
  getRoleSelfAssignmentState,
  hasNewlyAssignedSelfPromotionRoles,
  isLockedDeveloperAccount,
  isPrivilegedAccountRole,
  USER_PROTECTION_COPY,
} from '../utils/privilegedUserProtection'
import type { UserAccess } from '../types/user.types'
import { t } from '@/i18n/t'

interface UserRolesTabProps {
  userId: number
  access: UserAccess
}

export function UserRolesTab({ userId, access }: UserRolesTabProps) {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const currentUserId = useAuthStore((s) => s.user?.id)
  const isEditingSelf = currentUserId === userId
  const existingOwnedRoles = useMemo(() => access.roles.map((role) => role.name), [access.roles])
  const canAssignPrivileged = hasPermission('user-roles.assign-privileged')

  const { data: rolesData, isLoading: isLoadingRoles } = useRoles({ per_page: 200 })
  const { mutate: syncRoles, isPending } = useSyncUserRoles()
  const allRoles = getPaginatedItems(rolesData)

  // Without assign-management only the roles below the manager's are given, and a manager's own page is read-only.
  const canAssignManagement = hasPermission('user-roles.assign-management')
  const isManagementLocked =
    !canAssignManagement && !isEditingSelf && allRoles.some((role) => role.is_management && existingOwnedRoles.includes(role.name))
  // A developer account is read-only for non-developers; super-admin / developer roles are dev-only.
  const canSync =
    hasPermission('user-roles.sync-roles') &&
    !isManagementLocked &&
    !isLockedDeveloperAccount(existingOwnedRoles, hasPermission('users.manage-developers'))

  const [selected, setSelected] = useState<string[]>(() => access.roles.map((role) => role.name))

  const toggle = (name: string) => {
    const assignment = getRoleSelfAssignmentState(name, existingOwnedRoles, isEditingSelf)
    setSelected((prev) => {
      if (prev.includes(name)) return prev.filter((r) => r !== name)
      if (!assignment.canSelect) return prev
      return [...prev, name]
    })
  }

  const handleSave = () => {
    if (hasNewlyAssignedSelfPromotionRoles(selected, existingOwnedRoles, isEditingSelf)) {
      return
    }
    const message =
      selected.length === 0
        ? t('لم يتم تحديد أي دور — سيتم إزالة جميع الأدوار الحالية من هذا المستخدم. هل تريد الاستمرار؟')
        : t('حفظ هذه التعديلات سيستبدل الأدوار الحالية للمستخدم بالأدوار المحددة أعلاه. هل تريد الاستمرار؟')
    if (confirm(message)) {
      syncRoles(
        { id: userId, data: { roles: selected } },
        {
          onSuccess: () => navigate('/users'),
        }
      )
    }
  }

  if (isLoadingRoles) {
    return (
      <div className="flex items-center justify-center h-40">
        <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
        <ShieldAlert className="h-4 w-4 mt-0.5 flex-shrink-0" />
        <p className="text-start">
          
          {t('حفظ هذه التعديلات')} <strong>{t('سيستبدل')}</strong>  {t('الأدوار الحالية للمستخدم بالكامل — وليس إضافة إليها.')}
        </p>
      </div>

      {isManagementLocked && (
        <p className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          <Info className="h-4 w-4 shrink-0" />
          {t(USER_PROTECTION_COPY.managementUserLocked)}
        </p>
      )}

      {access.roles.length > 0 && (
        <div className="card p-4">
          <p className="text-sm font-medium text-slate-700 text-start mb-2">{t('الأدوار المعينة حالياً')}</p>
          <div className="flex flex-wrap gap-2">
            {access.roles.map((role) => (
              <span
                key={role.name}
                className="text-xs bg-navy-700/10 text-navy-700 px-2 py-1 rounded-md font-medium"
                dir="ltr"
              >
                {role.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="card p-4 space-y-1.5 max-h-[26rem] overflow-y-auto">
        {allRoles.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">{t('لا توجد أدوار متاحة')}</p>
        ) : (
          allRoles.map((role) => {
            const assignment = getRoleSelfAssignmentState(
              role.name,
              existingOwnedRoles,
              isEditingSelf
            )
            const managementBlocked = !canAssignManagement && Boolean(role.is_management)
            const blockedNewAssignment =
              !assignment.canSelect || managementBlocked || (!canAssignPrivileged && isPrivilegedAccountRole(role.name))
            return (
              <div key={role.id}>
                <label
                  className={`flex items-center gap-3 rounded-md px-3 py-2 hover:bg-slate-50 ${
                    blockedNewAssignment ? 'cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <Checkbox
                    checked={selected.includes(role.name)}
                    disabled={!canSync || isPending || blockedNewAssignment}
                    aria-label={role.name}
                    onChange={() => toggle(role.name)}
                  />
                  <span className="font-medium text-slate-700 text-sm" dir="ltr">
                    {role.name}
                  </span>
                  {isSystemRole(role.name) && (
                    <span className="text-[10px] bg-navy-700/10 text-navy-700 px-1.5 py-0.5 rounded font-medium text-start">
                      
                      {t('دور نظام')}
                    </span>
                  )}
                  <span className="text-xs text-slate-400 mr-auto text-start">
                    {role.permissions.length}  {t('صلاحية')}
                  </span>
                </label>
                {!canAssignPrivileged && isPrivilegedAccountRole(role.name) ? (
                  <p className="pe-10 pb-1 text-xs text-slate-500 text-start">
                    {t(USER_PROTECTION_COPY.privilegedRoleForbidden)}
                  </p>
                ) : assignment.blockedMessage ? (
                  <p className="pe-10 pb-1 text-xs text-slate-500 text-start">
                    {assignment.blockedMessage}
                  </p>
                ) : managementBlocked && !isManagementLocked ? (
                  <p className="pe-10 pb-1 text-xs text-slate-500 text-start">
                    {t(USER_PROTECTION_COPY.managementRoleForbidden)}
                  </p>
                ) : null}
              </div>
            )
          })
        )}
      </div>

      <Can
        permission="user-roles.sync-roles"
        fallback={
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Info className="h-4 w-4" />
            <span className="text-start">{t('ليس لديك صلاحية لتعديل أدوار المستخدمين')}</span>
          </div>
        }
      >
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500 text-start">
            
            {t('الأدوار المحددة:')} <span className="font-semibold text-navy-700">{selected.length}</span>
          </p>
          <Button onClick={handleSave} disabled={isPending || isManagementLocked}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            <ShieldCheck className="h-4 w-4 ms-2" />
            
            {t('حفظ الأدوار')}
          </Button>
        </div>
      </Can>
    </div>
  )
}
