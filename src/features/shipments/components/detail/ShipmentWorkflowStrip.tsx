import { Check } from 'lucide-react'
import {
  getDetailStageLabel,
  getStripStepState,
  isBeyondTransportStrip,
  WORKFLOW_STRIP_STEPS,
} from '../../utils/shipmentDetailPresentation'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'
import { DetailNotice, DetailPanel } from './DetailLayout'
import { t } from '@/i18n/t'

interface ShipmentWorkflowStripProps {
  shipment: Shipment
}

export function ShipmentWorkflowStrip({ shipment }: ShipmentWorkflowStripProps) {
  const current = shipment.current_stage as ShipmentStage
  const laterStage = isBeyondTransportStrip(current)

  return (
    <DetailPanel title={t('مسار الشحنة')} description={t('مراحل التشغيل من الاستقبال حتى النقل')}>
      <div className="flex flex-wrap items-stretch gap-2">
        {WORKFLOW_STRIP_STEPS.map((step, index) => {
          const state = getStripStepState(step.stage, current)
          const isCurrent = state === 'current'
          const isCompleted = state === 'completed'
          return (
            <div key={step.stage} className="flex min-w-0 items-center gap-2 sm:min-w-0">
              <div
                className={`min-w-0 flex-1 rounded-xl border px-3 py-2.5 transition-colors sm:min-w-[7.25rem] sm:flex-none ${
                  isCurrent
                    ? 'border-navy-700 bg-navy-50 shadow-[inset_3px_0_0_0_#1B4F9C]'
                    : isCompleted
                      ? 'border-green-200 bg-green-50/80'
                      : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {isCompleted ? <Check className="h-3.5 w-3.5 text-green-700" /> : null}
                  <span
                    className={`break-words text-sm ${
                      isCurrent
                        ? 'font-bold text-navy-800'
                        : isCompleted
                          ? 'font-medium text-green-800'
                          : 'text-slate-500'
                    }`}
                  >
                    {t(step.label)}
                  </span>
                </div>
                {isCurrent ? (
                  <p className="mt-1 break-words text-[11px] text-slate-500">
                    
                    {t('المسؤول:')} {shipment.current_assignee?.name ?? t('غير معيّن')}
                  </p>
                ) : null}
              </div>
              {index < WORKFLOW_STRIP_STEPS.length - 1 ? (
                <span className="text-lg leading-none text-slate-300" aria-hidden>
                  ←
                </span>
              ) : null}
            </div>
          )
        })}
      </div>
      {laterStage ? (
        <div className="mt-3">
          <DetailNotice tone="slate">
            
            {t('اكتملت مراحل التشغيل حتى النقل. المرحلة الحالية:')}{' '}
            <span className="font-semibold">{getDetailStageLabel(current)}</span>
          </DetailNotice>
        </div>
      ) : null}
      {current === 'cancelled' ? (
        <div className="mt-3">
          <DetailNotice tone="red">
            
            {t('الشحنة ملغاة — المرحلة المعروضة أعلاه للمرجع فقط.')}
          </DetailNotice>
        </div>
      ) : null}
    </DetailPanel>
  )
}
