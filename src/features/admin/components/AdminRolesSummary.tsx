import { useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { isSystemRole } from '@/features/roles/types/role.types'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { useAuthStore } from '@/store/authStore'
import type { AdminDashboardData } from '../hooks/useAdminDashboard'
import { t } from '@/i18n/t'

interface AdminRolesSummaryProps {
  data: AdminDashboardData
}

export function AdminRolesSummary({ data }: AdminRolesSummaryProps) {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canNavigateToRole = data.canShowRoles && hasPermission('roles.show')

  if (!data.canListRoles) return null

  return (
    <section className="card overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-800">{t('ملخص الأدوار')}</h2>
        {!data.hasFullEmployeeList && data.canListUsers && !data.isLoadingRolesSummary && (
          <p className="text-xs text-slate-500 mt-0.5">
            
            {t('عدد المستخدمين غير متاح — يتطلب تحميل قائمة الموظفين كاملة (حد أقصى 200)')}
          </p>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">{t('الدور')}</th>
              <th className="table-header-cell w-32">{t('عدد المستخدمين')}</th>
              <th className="table-header-cell w-32">{t('عدد الصلاحيات')}</th>
            </tr>
          </thead>
          <tbody>
            {data.isLoadingRolesSummary ? (
              <TableSkeleton rows={6} cols={3} />
            ) : data.roles.length === 0 ? (
              <EmptyState
                title={t('لا توجد أدوار')}
                description={t('لم يتم العثور على أدوار مسجّلة')}
                icon={ShieldCheck}
                colSpan={3}
              />
            ) : (
              data.roles.map((role) => {
                const userCount = data.roleUserCounts?.get(role.name)
                const userCountDisplay = userCount !== undefined ? userCount : '—'

                return (
                  <tr
                    key={role.id}
                    className={
                      canNavigateToRole
                        ? 'table-row cursor-pointer hover:bg-slate-50 transition-colors'
                        : 'table-row'
                    }
                    onClick={
                      canNavigateToRole
                        ? () => navigate(`/roles/${role.id}`)
                        : undefined
                    }
                  >
                    <td className="table-cell font-medium">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span dir="ltr">{role.name}</span>
                        {isSystemRole(role.name) && (
                          <span className="text-[10px] bg-navy-700/10 text-navy-700 px-1.5 py-0.5 rounded font-medium">
                            
                            {t('دور نظام')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="table-cell text-sm text-slate-600">{userCountDisplay}</td>
                    <td className="table-cell text-sm text-slate-600">{role.permissions.length}</td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
