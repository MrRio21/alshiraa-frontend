import type { LucideIcon } from 'lucide-react'
import {
  Users,
  UserCheck,
  UserX,
  Shield,
  KeyRound,
} from 'lucide-react'
import { KpiCard } from '@/features/dashboard/components/KpiCard'
import { Can } from '@/components/shared/Can'
import type { AdminDashboardData } from '../hooks/useAdminDashboard'
import { t } from '@/i18n/t'

interface KpiDefinition {
  key: string
  title: string
  value: number | null
  icon: LucideIcon
  variant: 'navy' | 'blue' | 'success' | 'warning' | 'info'
  href: string
  permission: string
  visible: boolean
}

function KpiSkeleton() {
  return (
    <div className="card p-5 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="w-11 h-11 rounded-2xl bg-slate-200" />
      </div>
      <div className="space-y-2">
        <div className="h-8 w-16 bg-slate-200 rounded" />
        <div className="h-4 w-28 bg-slate-100 rounded" />
      </div>
      <div className="flex items-end gap-0.5 mt-4 h-8">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex-1 rounded-sm bg-slate-100" style={{ height: `${40 + i * 5}%` }} />
        ))}
      </div>
    </div>
  )
}

interface AdminKpiGridProps {
  data: AdminDashboardData
}

export function AdminKpiGrid({ data }: AdminKpiGridProps) {
  const kpis: KpiDefinition[] = [
    {
      key: 'total',
      title: t('إجمالي الموظفين'),
      value: data.employeeTotal,
      icon: Users,
      variant: 'navy' as const,
      href: '/users',
      permission: 'users.index',
      visible: data.canListUsers,
    },
    {
      key: 'active',
      title: t('المستخدمون النشطون'),
      value: data.activeEmployees,
      icon: UserCheck,
      variant: 'success' as const,
      href: '/users?status=active',
      permission: 'users.index',
      visible: data.canListUsers,
    },
    {
      key: 'inactive',
      title: t('المستخدمون غير النشطين'),
      value: data.inactiveEmployees,
      icon: UserX,
      variant: 'warning' as const,
      href: '/users?status=inactive',
      permission: 'users.index',
      visible: data.canListUsers,
    },
    {
      key: 'roles',
      title: t('عدد الأدوار'),
      value: data.rolesCount,
      icon: Shield,
      variant: 'blue' as const,
      href: '/roles',
      permission: 'roles.index',
      visible: data.canListRoles,
    },
    {
      key: 'permissions',
      title: t('عدد الصلاحيات'),
      value: data.permissionsCount,
      icon: KeyRound,
      variant: 'info' as const,
      href: '/permissions',
      permission: 'permissions.index',
      visible: data.canListPermissions,
    },
  ].filter((kpi) => kpi.visible)

  if (kpis.length === 0) return null

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {kpis.map((kpi) =>
        data.isLoadingKpis ? (
          <KpiSkeleton key={kpi.key} />
        ) : (
          <Can key={kpi.key} permission={kpi.permission}>
            <KpiCard
              title={kpi.title}
              value={kpi.value ?? '—'}
              icon={kpi.icon}
              variant={kpi.variant}
              href={kpi.href}
            />
          </Can>
        )
      )}
    </div>
  )
}
