import type { LucideIcon } from 'lucide-react'
import { Ship, Users, Package, Shield } from 'lucide-react'
import type { DashboardStats } from '../hooks/useDashboardStats'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface QuickStatCardProps {
  title: string
  value: number
  icon: LucideIcon
  color: string
  isLoading?: boolean
}

function QuickStatCard({ title, value, icon: Icon, color, isLoading }: QuickStatCardProps) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div
        className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}15` }}
      >
        <Icon className="h-6 w-6" style={{ color }} />
      </div>
      <div>
        <p className="text-sm text-slate-500">{title}</p>
        {isLoading ? (
          <div className="mt-1 h-7 w-12 animate-pulse rounded bg-slate-100" />
        ) : (
          <p className="text-2xl font-bold text-slate-800">{value.toLocaleString(getDateLocale())}</p>
        )}
      </div>
    </div>
  )
}

interface QuickStatsRowProps {
  stats?: DashboardStats
  isLoading?: boolean
}

export function QuickStatsRow({ stats, isLoading }: QuickStatsRowProps) {
  const cards = [
    {
      title: t('الشحنات النشطة'),
      value: stats?.active_shipments ?? 0,
      icon: Ship,
      color: '#1B4F9C',
    },
    {
      title: t('العملاء'),
      value: stats?.total_clients ?? 0,
      icon: Users,
      color: '#3b82f6',
    },
    {
      title: t('الحاويات'),
      value: stats?.total_containers ?? 0,
      icon: Package,
      color: '#0ea5e9',
    },
    {
      title: t('التخليص المعلق'),
      value: stats?.pending_clearance ?? 0,
      icon: Shield,
      color: '#f59e0b',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {cards.map((card) => (
        <QuickStatCard key={card.title} {...card} isLoading={isLoading} />
      ))}
    </div>
  )
}
