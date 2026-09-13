import { StatsCards } from './StatsCards'
import { t } from '@/i18n/t'

export function DashboardHome() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">{t('لوحة التحكم')}</h1>
      <StatsCards />
    </div>
  )
}
