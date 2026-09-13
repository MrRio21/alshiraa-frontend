import type { LucideIcon } from 'lucide-react'
import {
  Package,
  ArrowDown,
  ArrowUp,
  ArrowRightLeft,
  Anchor,
  MapPin,
  Plane,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Shipment } from '../types/shipment.type'
import { t } from '@/i18n/t'

interface StatCardProps {
  title: string
  value: number | string
  icon: LucideIcon
  color: string
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <div
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-lg text-white flex-shrink-0',
          color
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs text-slate-500">{title}</p>
        <p className="text-lg font-bold text-slate-800">{value}</p>
      </div>
    </div>
  )
}

interface ShipmentStatsCardsProps {
  shipments: Shipment[]
  totalCount: number
}

export function ShipmentStatsCards({ shipments, totalCount }: ShipmentStatsCardsProps) {
  const importCount = shipments.filter((s) => s.operation_type === 'import').length
  const exportCount = shipments.filter((s) => s.operation_type === 'export').length
  const transitCount = shipments.filter((s) => s.operation_type === 'transit').length

  const seaCount = shipments.filter((s) => s.shipment_mode === 'sea').length
  const landCount = shipments.filter((s) => s.shipment_mode === 'land').length
  const airCount = shipments.filter((s) => s.shipment_mode === 'air').length

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-7">
      <StatCard title={t('إجمالي الشحنات')} value={totalCount} icon={Package} color="bg-navy-700" />
      <StatCard title={t('استيراد')} value={importCount} icon={ArrowDown} color="bg-blue-600" />
      <StatCard title={t('تصدير')} value={exportCount} icon={ArrowUp} color="bg-green-600" />
      <StatCard title={t('عبور')} value={transitCount} icon={ArrowRightLeft} color="bg-orange-600" />
      <StatCard title={t('بحري')} value={seaCount} icon={Anchor} color="bg-blue-600" />
      <StatCard title={t('بري')} value={landCount} icon={MapPin} color="bg-green-600" />
      <StatCard title={t('جوي')} value={airCount} icon={Plane} color="bg-purple-600" />
    </div>
  )
}
