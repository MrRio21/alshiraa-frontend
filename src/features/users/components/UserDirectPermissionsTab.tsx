import { useState } from 'react'
import { Loader2, KeyRound, ShieldAlert, Info, AlertTriangle } from 'lucide-react'
import { useAllPermissions } from '@/features/permissions/hooks/usePermissions'
import {
  groupPermissionsByResource,
  getPermissionDisplayLabel,
} from '@/features/permissions/utils/permissionGrouping'
import { PermissionsGroupSelector } from '@/components/shared/PermissionsGroupSelector'
import { useSyncUserPermissions } from '../hooks/useUsers'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import type { UserAccess } from '../types/user.types'
import { t } from '@/i18n/t'
import { isLockedDeveloperAccount } from '../utils/privilegedUserProtection'

interface UserDirectPermissionsTabProps {
  userId: number
  access: UserAccess
}

export function UserDirectPermissionsTab({ userId, access }: UserDirectPermissionsTabProps) {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  // A developer account is read-only for non-developers.
  const canSync =
    hasPermission('user-roles.sync-permissions') &&
    !isLockedDeveloperAccount(access.roles.map((role) => role.name), hasPermission('users.manage-developers'))

  const { data: allPermissions, isLoading: isLoadingPermissions } = useAllPermissions()
  const { mutate: syncPermissions, isPending, isSuccess } = useSyncUserPermissions()
  const groups = groupPermissionsByResource(allPermissions ?? [])

  const [selected, setSelected] = useState<string[]>(() =>
    access.hasDirectPermissionsField ? access.directPermissions.map((p) => p.name) : []
  )

  const handleSave = () => {
    const message =
      selected.length === 0
        ? t('لم يتم تحديد أي صلاحية مباشرة — سيتم إزالة جميع الصلاحيات المباشرة الحالية. هل تريد الاستمرار؟')
        : t('حفظ هذه التعديلات سيستبدل جميع الصلاحيات المباشرة الحالية للمستخدم بالصلاحيات المحددة أعلاه. هل تريد الاستمرار؟')
    if (confirm(message)) {
      syncPermissions({ id: userId, data: { permissions: selected } })
    }
  }

  const roleDerivedPermissions = access.hasDirectPermissionsField
    ? access.effectivePermissions.filter(
        (permission) => !access.directPermissions.some((direct) => direct.name === permission.name)
      )
    : access.effectivePermissions

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-lg bg-navy-50 border border-navy-100 px-4 py-3 text-sm text-navy-800">
        <KeyRound className="h-4 w-4 mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-semibold text-start">{t('استثناءات مباشرة للمستخدم')}</p>
          <p className="mt-0.5 text-navy-700/80 text-start">
            
            {t('هذه الصلاحيات تُمنح للمستخدم بشكل مباشر بصرف النظر عن أدواره. نموذج الوصول الأساسي: مستخدم ← دور ← صلاحيات.')}
          </p>
        </div>
      </div>

      {!access.hasDirectPermissionsField && (
        <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-700">
          <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-500" />
          <p className="text-start">
            
            {t('واجهة برمجة التطبيقات لا تُرجع حقل صلاحيات مباشرة منفصل (`direct_permissions`). لذلك لا يمكن تحديد الصلاحيات المباشرة الحالية تلقائياً — يُعرض أدناه فقط')}{' '}
            <strong>{t('الصلاحيات الفعلية')}</strong>  {t('(دور + مباشرة). عند الحفظ، يُستبدل مجموعة الصلاحيات المباشرة بالكامل بما تحدده هنا.')}
          </p>
        </div>
      )}

      <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
        <ShieldAlert className="h-4 w-4 mt-0.5 flex-shrink-0" />
        <p className="text-start">
          
          {t('حفظ هذه التعديلات')} <strong>{t('سيستبدل')}</strong>  {t('جميع الصلاحيات المباشرة الحالية — وليس إضافة إليها.')}
        </p>
      </div>

      {access.effectivePermissions.length > 0 && (
        <details className="card p-4" open>
          <summary className="cursor-pointer text-sm font-medium text-slate-700 text-start">
            
            {t('الصلاحيات الفعلية (دور + مباشرة) —')} {access.effectivePermissions.length}
          </summary>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {access.effectivePermissions.map((permission) => (
              <span
                key={permission.name}
                className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-md"
              >
                {getPermissionDisplayLabel(permission)}
              </span>
            ))}
          </div>
        </details>
      )}

      {roleDerivedPermissions.length > 0 && access.hasDirectPermissionsField && (
        <details className="card p-4">
          <summary className="cursor-pointer text-sm font-medium text-slate-700 text-start">
            
            {t('صلاحيات موروثة من الأدوار —')} {roleDerivedPermissions.length}
          </summary>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {roleDerivedPermissions.map((permission) => (
              <span
                key={permission.name}
                className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-md"
              >
                {getPermissionDisplayLabel(permission)}
              </span>
            ))}
          </div>
        </details>
      )}

      <div className="card p-4">
        <PermissionsGroupSelector
          groups={groups}
          selected={selected}
          onChange={setSelected}
          disabled={!canSync || isPending}
          isLoading={isLoadingPermissions}
        />
      </div>

      <Can
        permission="user-roles.sync-permissions"
        fallback={
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Info className="h-4 w-4" />
            <span className="text-start">{t('ليس لديك صلاحية لتعديل الصلاحيات المباشرة للمستخدمين')}</span>
          </div>
        }
      >
        <div className="flex items-center justify-end gap-3">
          {isSuccess && <span className="text-sm text-emerald-600">{t('تم الحفظ')}</span>}
          <Button onClick={handleSave} disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            
            {t('حفظ الصلاحيات المباشرة')}
          </Button>
        </div>
      </Can>
    </div>
  )
}
