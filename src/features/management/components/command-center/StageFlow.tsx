import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ACTIVE_SHIPMENT_STAGES, type CommandCenterResponse } from '../../types/management.type'
import { formatAgeMinutes } from '../../utils/aging'
import { getStageLabel } from '../../utils/managementLabels'
import { findBottleneckStage } from '../../utils/stageFlow'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface StageFlowProps {
  commandCenter: CommandCenterResponse
}

export function StageFlow({ commandCenter }: StageFlowProps) {
  const agingByStage = new Map(commandCenter.stage_aging.map((entry) => [entry.stage, entry]))
  const bottleneck = findBottleneckStage(commandCenter)
  const totalActive = commandCenter.shipments.total_active

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-800">{t('التدفق التشغيلي')}</h2>
          <p className="text-xs text-slate-500">{t('أين تتجمع الشحنات الآن، وكم بقيت في مرحلتها الحالية')}</p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {ACTIVE_SHIPMENT_STAGES.map((stage, index) => {
          const aging = agingByStage.get(stage)
          const count = aging?.count ?? commandCenter.shipments.by_stage[stage] ?? 0
          const isBottleneck = bottleneck === stage
          const share = totalActive > 0 ? Math.round((count / totalActive) * 100) : 0

          return (
            <div key={stage} className="flex min-w-[9.5rem] flex-1 items-stretch gap-2">
              <div
                className={`flex-1 rounded-xl border px-3 py-3 ${
                  isBottleneck
                    ? 'border-amber-200 bg-amber-50/70'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-800">{getStageLabel(stage)}</p>
                  {isBottleneck && (
                    <span className="text-[10px] font-medium text-amber-700">{t('تجمّع')}</span>
                  )}
                </div>
                <p className="mt-1 text-2xl font-bold tabular-nums text-navy-900">
                  {count.toLocaleString(getDateLocale())}
                </p>
                <div className="mt-2 h-1 rounded-full bg-slate-200">
                  <div
                    className={`h-1 rounded-full ${isBottleneck ? 'bg-amber-500' : 'bg-navy-600'}`}
                    style={{ width: `${share}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  
                  {t('متوسط البقاء')} {count > 0 ? formatAgeMinutes(aging?.average_age_minutes ?? 0) : '—'}
                </p>
                <p className="text-[11px] text-slate-500">
                  
                  {t('أقدم معاملة')} {count > 0 ? formatAgeMinutes(aging?.oldest_age_minutes ?? 0) : '—'}
                </p>
                {aging?.oldest_shipment_id ? (
                  <Link
                    to={`/shipments/${aging.oldest_shipment_id}`}
                    className="mt-2 inline-flex text-[11px] font-medium text-navy-700 hover:underline"
                  >
                    
                    {t('فتح')} {aging.oldest_shipment_reference || `#${aging.oldest_shipment_id}`}
                  </Link>
                ) : null}
              </div>
              {index < ACTIVE_SHIPMENT_STAGES.length - 1 && (
                <div className="hidden items-center text-slate-300 sm:flex">
                  <ArrowLeft className="h-4 w-4" />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
