import { Ship, Users, Clock, CheckCircle, DollarSign, Truck } from 'lucide-react'
import { useDashboardStats } from '../hooks/useDashboardStats'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

export function StatsCards() {
  const { data: stats, isLoading } = useDashboardStats()

  const items = [
    { label: t('الشحنات النشطة'), value: stats?.active_shipments ?? 0, icon: Ship, color: 'bg-blue-500' },
    { label: t('العملاء'), value: stats?.total_clients ?? 0, icon: Users, color: 'bg-green-500' },
    { label: t('بانتظار التخليص'), value: stats?.pending_clearance ?? 0, icon: Clock, color: 'bg-yellow-500' },
    { label: t('تم التسليم'), value: stats?.delivered_shipments ?? 0, icon: CheckCircle, color: 'bg-emerald-500' },
    { label: t('السائقين المتاحين'), value: stats?.available_drivers ?? 0, icon: Truck, color: 'bg-purple-500' },
    {
      label: t('الإيرادات الشهرية'),
      value: stats?.monthly_revenue
        ? `${stats.monthly_revenue.toLocaleString(getDateLocale())} ر.س`
        : t('0 ر.س'),
      icon: DollarSign,
      color: 'bg-indigo-500',
    },
  ]

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white p-6 rounded-lg shadow-sm border animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
            <div className="h-8 bg-gray-200 rounded w-1/3" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((item) => (
        <div key={t(item.label)} className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">{t(item.label)}</p>
              <p className="text-2xl font-bold mt-1">{item.value}</p>
            </div>
            <div className={`${item.color} p-3 rounded-full text-white`}>
              <item.icon className="h-6 w-6" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
