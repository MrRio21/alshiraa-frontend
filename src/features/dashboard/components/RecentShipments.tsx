import { Link } from 'react-router-dom'
import { Ship, ChevronLeft } from 'lucide-react'
import type { Shipment } from '@/features/shipments/types/shipment.type'
import { TransactionBadge } from '@/components/shared/TransactionBadge'
import { STAGE_LABELS, formatShipmentNumber } from '@/features/shipments/utils/shipmentLabels'
import type { ShipmentStage } from '@/features/shipments/types/shipment.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

function formatDate(date: string | null | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleDateString(getDateLocale())
}

interface RecentShipmentsProps {
  shipments: Shipment[]
  isLoading?: boolean
}

export function RecentShipments({ shipments, isLoading }: RecentShipmentsProps) {
  return (
    <div className="card">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-navy-50 flex items-center justify-center">
            <Ship className="w-4 h-4 text-navy-700" />
          </div>
          <h3 className="font-semibold text-slate-800 text-sm">{t('آخر الشحنات')}</h3>
        </div>
        <Link
          to="/shipments"
          className="text-xs text-navy-700 hover:text-navy-900 font-medium flex items-center gap-1"
        >
          
          {t('عرض الكل')}
          <ChevronLeft className="w-3 h-3" />
        </Link>
      </div>

      <div className="divide-y divide-slate-50">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-3">
              <div className="h-4 w-24 bg-slate-100 rounded animate-pulse" />
              <div className="h-4 flex-1 bg-slate-100 rounded animate-pulse" />
              <div className="h-5 w-16 bg-slate-100 rounded-full animate-pulse" />
              <div className="h-4 w-20 bg-slate-100 rounded animate-pulse" />
            </div>
          ))
        ) : shipments.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-slate-400">
            
            {t('لا توجد شحنات حديثة')}
          </div>
        ) : (
          shipments.map((shipment) => (
            <Link
              key={shipment.id}
              to={`/shipments/${shipment.id}`}
              className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50/50 transition-colors"
            >
              <span className="mono text-xs font-medium text-navy-700 w-24 flex-shrink-0">
                {formatShipmentNumber(shipment)}
              </span>
              <span className="text-sm text-slate-700 flex-1 truncate">
                {shipment.client?.name_ar ?? '—'}
              </span>
              <TransactionBadge type={shipment.operation_type} />
              <span className="badge badge-secondary text-xs">
                {t(STAGE_LABELS[shipment.current_stage as ShipmentStage]) ??
                  shipment.current_stage}
              </span>
              <span className="text-xs text-slate-400 w-20 flex-shrink-0">
                {formatDate(shipment.expected_arrival_at ?? shipment.transaction_date)}
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
