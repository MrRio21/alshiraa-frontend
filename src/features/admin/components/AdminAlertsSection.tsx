import { Link } from 'react-router-dom'
import { AlertTriangle, UserX, ShieldOff, Users } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import type { AdminDashboardData } from '../hooks/useAdminDashboard'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface AdminAlert {
  key: string
  title: string
  description: string
  count: number
  icon: typeof AlertTriangle
  href?: string
  permission?: string
  variant: 'warning' | 'danger' | 'info'
}

interface AdminAlertsSectionProps {
  data: AdminDashboardData
}

const VARIANT_CLASSES = {
  warning: 'border-amber-200 bg-amber-50/50',
  danger: 'border-red-200 bg-red-50/50',
  info: 'border-blue-200 bg-blue-50/50',
} as const

const ICON_VARIANT_CLASSES = {
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
} as const

function AdminAlertCard({ alert }: { alert: AdminAlert }) {
  const Icon = alert.icon

  const body = (
    <div
      className={`rounded-xl border p-4 flex items-start gap-3 ${VARIANT_CLASSES[alert.variant]} ${
        alert.href ? 'hover:shadow-sm transition-shadow' : ''
      }`}
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${ICON_VARIANT_CLASSES[alert.variant]}`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="font-medium text-slate-800 text-sm">{alert.title}</p>
          <span className="text-lg font-bold text-slate-800 mono">{alert.count.toLocaleString(getDateLocale())}</span>
        </div>
        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{alert.description}</p>
      </div>
    </div>
  )

  if (alert.href) {
    return (
      <Link to={alert.href} className="block">
        {body}
      </Link>
    )
  }

  return body
}

export function AdminAlertsSection({ data }: AdminAlertsSectionProps) {
  const alerts: AdminAlert[] = []

  if (
    data.canListUsers &&
    data.hasFullEmployeeList &&
    data.employeesWithoutRoles != null &&
    data.employeesWithoutRoles > 0
  ) {
    alerts.push({
      key: 'no-role',
      title: t('موظفون بدون دور'),
      description: t('حسابات موظفين لا تحمل أي دور — راجع قائمة المستخدمين لتعيين الأدوار.'),
      count: data.employeesWithoutRoles,
      icon: Users,
      href: '/users',
      permission: 'users.index',
      variant: 'warning',
    })
  }

  if (
    data.canListUsers &&
    data.inactiveEmployees != null &&
    data.inactiveEmployees > 0
  ) {
    alerts.push({
      key: 'inactive',
      title: t('مستخدمون غير نشطين'),
      description: t('حسابات موظفين معطّلة حاليًا — قد تحتاج مراجعة أو إعادة تفعيل.'),
      count: data.inactiveEmployees,
      icon: UserX,
      href: '/users?status=inactive',
      permission: 'users.index',
      variant: 'danger',
    })
  }

  if (
    data.canListRoles &&
    data.canListUsers &&
    data.hasFullEmployeeList &&
    data.rolesWithoutUsers != null &&
    data.rolesWithoutUsers > 0
  ) {
    alerts.push({
      key: 'empty-roles',
      title: t('أدوار بدون مستخدمين'),
      description: t('أدوار لا يستخدمها أي موظف حاليًا — قد تكون زائدة أو لم تُعيَّن بعد.'),
      count: data.rolesWithoutUsers,
      icon: ShieldOff,
      href: '/roles',
      permission: 'roles.index',
      variant: 'info',
    })
  }

  const visibleAlerts = alerts.filter((alert) => alert.count > 0)

  if (visibleAlerts.length === 0 && !data.isLoadingKpis) {
    return (
      <section className="card p-6">
        <h2 className="text-base font-semibold text-slate-800 mb-3">{t('تنبيهات إدارية')}</h2>
        <div className="flex items-start gap-3 text-slate-500">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p className="text-sm">{t('لا توجد تنبيهات إدارية حالياً بناءً على البيانات المتاحة.')}</p>
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-slate-800">{t('تنبيهات إدارية')}</h2>
      <div className="space-y-3">
        {visibleAlerts.map((alert) =>
          alert.permission ? (
            <Can key={alert.key} permission={alert.permission}>
              <AdminAlertCard alert={alert} />
            </Can>
          ) : (
            <AdminAlertCard key={alert.key} alert={alert} />
          )
        )}
      </div>
    </section>
  )
}
