import { Settings, RefreshCw } from 'lucide-react'
import { useAdminDashboard } from '../hooks/useAdminDashboard'
import { AdminKpiGrid } from './AdminKpiGrid'
import { AdminQuickActions } from './AdminQuickActions'
import { AdminRolesSummary } from './AdminRolesSummary'
import { AdminAlertsSection } from './AdminAlertsSection'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n/t'

export default function AdminPage() {
  const dashboard = useAdminDashboard()

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Settings className="w-5 h-5 text-navy-700" />
            <h1 className="text-xl font-bold text-slate-800">{t('الإدارة')}</h1>
          </div>
          <p className="text-slate-500 text-sm">
            
            {t('لوحة إدارة الوصول — المستخدمون والأدوار والصلاحيات')}
          </p>
        </div>
        {dashboard.hasError && (
          <Button type="button" variant="outline" size="sm" onClick={() => dashboard.refetch()}>
            <RefreshCw className="w-4 h-4 ms-1" />
            
            {t('إعادة المحاولة')}
          </Button>
        )}
      </div>

      <AdminKpiGrid data={dashboard} />

      <AdminQuickActions />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AdminRolesSummary data={dashboard} />
        <AdminAlertsSection data={dashboard} />
      </div>
    </div>
  )
}
