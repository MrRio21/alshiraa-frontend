import { BarChart3 } from 'lucide-react'
import { t } from '@/i18n/t'

interface DistributionItem {
  label: string
  value: number
  color: string
}

interface ShipmentDistributionProps {
  importCount: number
  exportCount: number
  transitCount: number
  totalShipments: number
  isLoading?: boolean
}

export function ShipmentDistribution({
  importCount,
  exportCount,
  transitCount,
  totalShipments,
  isLoading,
}: ShipmentDistributionProps) {
  const items: DistributionItem[] = [
    { label: t('استيراد'), value: importCount, color: 'bg-navy-700' },
    { label: t('تصدير'), value: exportCount, color: 'bg-blue-400' },
    { label: t('ترانزيت'), value: transitCount, color: 'bg-cyan-400' },
  ]

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-5">
        <div className="w-8 h-8 rounded-lg bg-navy-50 flex items-center justify-center">
          <BarChart3 className="w-4 h-4 text-navy-700" />
        </div>
        <h3 className="font-semibold text-slate-800 text-sm">{t('توزيع المعاملات')}</h3>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 bg-slate-100 rounded animate-pulse w-3/4" />
              <div className="h-2 bg-slate-100 rounded-full animate-pulse" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const percent = totalShipments > 0 ? Math.round((item.value / totalShipments) * 100) : 0

            return (
              <div key={t(item.label)}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm text-slate-600">{t(item.label)}</span>
                  <div className="flex items-center gap-2">
                    <span className="mono text-sm font-semibold text-slate-800">{item.value}</span>
                    <span className="text-xs text-slate-400">{percent}%</span>
                  </div>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all duration-700`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
