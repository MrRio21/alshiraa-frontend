import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  Power,
  UserCog,
  Calendar,
  ShieldCheck,
  KeyRound,
  AlertTriangle,
} from 'lucide-react'
import { useUser, useUserRolesAndPermissions, useDeleteUser, useChangeUserStatus } from '../hooks/useUsers'
import { getPermissionDisplayLabel } from '@/features/permissions/utils/permissionGrouping'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { UserRolesTab } from './UserRolesTab'
import { UserDeleteControl } from './UserDeleteControl'
import { UserManagementAudit } from '@/features/management/components/audit/UserManagementAudit'
import {
  MANAGEMENT_ACCESS_CONTROL_USER_VIEW,
  MANAGEMENT_AUDIT_VIEW,
} from '@/features/management/constants/permissions'
import { UserDirectPermissionsTab } from './UserDirectPermissionsTab'
import { UserRoleBadges } from './UserRoleBadges'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { getDepartmentDisplayName } from '@/features/departments/utils/departmentLabels'
import { getCoverageAreaDisplayName } from '@/features/representative-coverage-areas/types/representativeCoverageArea.type'
import { normalizeUserRoleList, getRoleName } from '../utils/userRoles'
import { getUserAccountStatusLabel, isUserActive } from '../utils/userStatus'
import {
  coverageAreasForUser,
  extractCoverageAreaIds,
  isRepresentativeDepartmentCode,
} from '../utils/representativeCoverage'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'


interface DetailCardProps {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}

function DetailCard({ icon, title, children }: DetailCardProps) {
  return (
    <div className="card p-6" dir="rtl">
      <div className="flex items-center gap-2 mb-4 text-navy-700">
        {icon}
        <h2 className="font-semibold text-slate-800 text-right">{title}</h2>
      </div>
      {children}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4" dir="rtl">
      <span className="text-slate-500 flex-shrink-0 text-right">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value}</span>
    </div>
  )
}

export function UserDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const userId = id ? parseInt(id, 10) : 0
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const currentUserId = useAuthStore((s) => s.user?.id)

  const { data: user, isLoading } = useUser(userId)
  const { data: access, isLoading: isLoadingAccess } = useUserRolesAndPermissions(
    hasPermission('user-roles.show') ? userId : undefined
  )
  const { mutate: deleteUser, isPending: isDeleting } = useDeleteUser()
  const { mutate: changeStatus, isPending: isChangingStatus } = useChangeUserStatus()

  const initialTab = searchParams.get('tab') ?? 'overview'
  const [tab, setTab] = useState(initialTab)

  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (tab === 'overview') next.delete('tab')
        else next.set('tab', tab)
        return next
      },
      { replace: true }
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const roleNames = useMemo(() => {
    if (access?.roles.length) return access.roles.map(getRoleName)
    return normalizeUserRoleList(user?.roles).map(getRoleName)
  }, [access, user])

  const rolesTabKey = access
    ? access.roles
        .map((role) => role.name)
        .sort()
        .join('|')
    : 'loading'

  const permissionsTabKey = access
    ? [
        access.hasDirectPermissionsField ? 'direct' : 'no-direct',
        ...access.directPermissions.map((p) => p.name).sort(),
        ...access.effectivePermissions.map((p) => p.name).sort(),
      ].join('|')
    : 'loading'

  const handleToggleStatus = () => {
    if (!user) return
    const nextStatus = isUserActive(user) ? 0 : 1
    const verb = nextStatus === 1 ? t('تفعيل') : t('إيقاف')
    if (confirm(t('هل تريد {{verb}} حساب "{{name}}"؟', { verb, name: user.name }))) {
      changeStatus({ id: user.id, data: { status: nextStatus } })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!user) {
    return <div className="p-8 text-center text-slate-500">{t('المستخدم غير موجود')}</div>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2" dir="rtl">
            <Link to="/users" className="hover:text-navy-700 transition-colors">
              
              {t('المستخدمون')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تفاصيل المستخدم')}</span>
          </div>
          <div className="flex items-center gap-3">
            <UserAvatar name={user.name} imageUrl={user.profile_image_url} size="lg" />
            <div>
              <h1 className="text-xl font-bold text-slate-800 text-right">{user.name}</h1>
              <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
                {user.email}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link to="/users">
            <Button variant="outline">{t('العودة للقائمة')}</Button>
          </Link>
          <Can permission={MANAGEMENT_ACCESS_CONTROL_USER_VIEW}>
            <Link to={`/management/access-control/users/${user.id}`}>
              <Button variant="outline">{t('عرض صلاحيات المستخدم')}</Button>
            </Link>
          </Can>
          <Can permission="users.change-status">
            <Button variant="outline" onClick={handleToggleStatus} disabled={isChangingStatus}>
              {isChangingStatus ? (
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
              ) : (
                <Power className="h-4 w-4 ml-2" />
              )}
              {isUserActive(user) ? t('إيقاف الحساب') : t('تفعيل الحساب')}
            </Button>
          </Can>
          <Can permission="users.update">
            <Link to={`/users/${user.id}/edit`}>
              <Button>
                <Pencil className="h-4 w-4 ml-2" />
                
                {t('تعديل')}
              </Button>
            </Link>
          </Can>
          <Can permission="users.destroy">
            <UserDeleteControl
              currentUserId={currentUserId}
              targetUserId={user.id}
              targetRoles={roleNames}
              targetName={user.name}
              isDeleting={isDeleting}
              variant="button"
              onConfirmDelete={() =>
                deleteUser(user.id, { onSuccess: () => navigate('/users') })
              }
            />
          </Can>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview" className="text-right">
            
            {t('نظرة عامة')}
          </TabsTrigger>
          <Can permission="user-roles.show" fallback={null}>
            <TabsTrigger value="roles" className="text-right">
              
              {t('الأدوار')}
            </TabsTrigger>
            <TabsTrigger value="permissions" className="text-right">
              
              {t('الصلاحيات المباشرة')}
            </TabsTrigger>
          </Can>
          <Can permission={MANAGEMENT_AUDIT_VIEW} fallback={null}>
            <TabsTrigger value="audit" className="text-right">
              
              {t('سجل التغييرات')}
            </TabsTrigger>
          </Can>
        </TabsList>

        <TabsContent value="overview" className="space-y-5" dir="rtl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <DetailCard icon={<UserCog className="h-5 w-5" />} title={t('بيانات الحساب')}>
              <div className="space-y-3">
                <DetailRow label={t('الاسم:')} value={user.name} />
                <DetailRow label={t('البريد الإلكتروني:')} value={<span dir="ltr">{user.email}</span>} />
                <DetailRow label={t('القسم:')} value={getDepartmentDisplayName(user.department)} />
                {isRepresentativeDepartmentCode(user.department?.code) ? (
                  <DetailRow
                    label={t('نطاق عمل المندوب:')}
                    value={
                      coverageAreasForUser(user).length > 0 ? (
                        <span className="text-right">
                          {coverageAreasForUser(user)
                            .map((area) => getCoverageAreaDisplayName(area))
                            .join('، ')}
                        </span>
                      ) : extractCoverageAreaIds(user).length > 0 ? (
                        extractCoverageAreaIds(user).join('، ')
                      ) : (
                        '—'
                      )
                    }
                  />
                ) : null}
                <DetailRow
                  label={t('الحالة:')}
                  value={
                    <StatusBadge
                      variant={isUserActive(user) ? 'success' : 'danger'}
                      label={getUserAccountStatusLabel(user)}
                    />
                  }
                />
              </div>
            </DetailCard>

            <DetailCard icon={<ShieldCheck className="h-5 w-5" />} title={t('الأدوار المعينة')}>
              {roleNames.length > 0 ? (
                <UserRoleBadges roles={access?.roles ?? user.roles} />
              ) : (
                <p className="text-sm text-slate-400 text-right">{t('لا توجد أدوار معينة لهذا المستخدم')}</p>
              )}
            </DetailCard>

            {user.permissions.length > 0 && (
              <DetailCard
                icon={<KeyRound className="h-5 w-5" />}
                title={t('الصلاحيات المباشرة (استثناءات)')}
              >
                <div className="flex flex-wrap gap-1.5">
                  {user.permissions.map((permission) => (
                    <span
                      key={permission.id ?? permission.name}
                      className="text-xs bg-amber-50 text-amber-700 px-2 py-1 rounded-md"
                    >
                      {getPermissionDisplayLabel(permission)}
                    </span>
                  ))}
                </div>
              </DetailCard>
            )}
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
            <Calendar className="h-4 w-4" />
            <span>{t('تم الإنشاء:')} {new Date(user.created_at).toLocaleDateString(getDateLocale())}</span>
            <span>•</span>
            <span>{t('آخر تحديث:')} {new Date(user.updated_at).toLocaleDateString(getDateLocale())}</span>
          </div>
        </TabsContent>

        <TabsContent value="roles" dir="rtl">
          {!hasPermission('user-roles.show') ? (
            <NoAccessNotice />
          ) : isLoadingAccess || !access ? (
            <div className="flex items-center justify-center h-40">
              <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
            </div>
          ) : (
            <UserRolesTab key={rolesTabKey} userId={user.id} access={access} />
          )}
        </TabsContent>

        <TabsContent value="permissions" dir="rtl">
          {!hasPermission('user-roles.show') ? (
            <NoAccessNotice />
          ) : isLoadingAccess || !access ? (
            <div className="flex items-center justify-center h-40">
              <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
            </div>
          ) : (
            <UserDirectPermissionsTab key={permissionsTabKey} userId={user.id} access={access} />
          )}
        </TabsContent>

        <TabsContent value="audit" dir="rtl">
          {!hasPermission(MANAGEMENT_AUDIT_VIEW) ? (
            <NoAccessNotice />
          ) : (
            <div className="card p-5">
              <h2 className="mb-1 font-semibold text-slate-800">{t('سجل التغييرات')}</h2>
              <p className="mb-4 text-sm text-slate-500">
                
                {t('الأدوار والصلاحيات والقسم وتفعيل الحساب والإجراءات الإدارية على هذا المستخدم')}
              </p>
              <UserManagementAudit userId={user.id} enabled={tab === 'audit'} />
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function NoAccessNotice() {
  return (
    <div className="card p-6 flex items-center gap-3 text-slate-500" dir="rtl">
      <AlertTriangle className="h-5 w-5 text-amber-500" />
      <p className="text-sm text-right">{t('ليس لديك صلاحية لعرض هذا القسم')}</p>
    </div>
  )
}
