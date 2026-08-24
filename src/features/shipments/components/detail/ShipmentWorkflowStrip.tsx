import { Check } from 'lucide-react'
import {
  getDetailStageLabel,
  getStripStepState,
  isBeyondTransportStrip,
  WORKFLOW_STRIP_STEPS,
} from '../../utils/shipmentDetailPresentation'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'

interface ShipmentWorkflowStripProps {
  shipment: Shipment
}

export function ShipmentWorkflowStrip({ shipment }: ShipmentWorkflowStripProps) {
  const current = shipment.current_stage as ShipmentStage
  const laterStage = isBeyondTransportStrip(current)

  return (
    <div className="card p-4 space-y-3">
      <h2 className="text-sm font-semibold text-slate-800">مسار الشحنة</h2>
      <div className="flex flex-wrap items-center gap-2" dir="rtl">
        {WORKFLOW_STRIP_STEPS.map((step, index) => {
          const state = getStripStepState(step.stage, current)
          const isCurrent = state === 'current'
          const isCompleted = state === 'completed'
          return (
            <div key={step.stage} className="flex items-center gap-2">
              <div
                className={`rounded-lg border px-3 py-2 min-w-[7.5rem] ${
                  isCurrent
                    ? 'border-navy-700 bg-navy-50 ring-1 ring-navy-700'
                    : isCompleted
                      ? 'border-green-200 bg-green-50'
                      : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {isCompleted && <Check className="w-3.5 h-3.5 text-green-700" />}
                  <span
                    className={`text-sm ${
                      isCurrent
                        ? 'font-bold text-navy-800'
                        : isCompleted
                          ? 'font-medium text-green-800'
                          : 'text-slate-500'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {isCurrent && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    المسؤول: {shipment.current_assignee?.name ?? 'غير معيّن'}
                  </p>
                )}
              </div>
              {index < WORKFLOW_STRIP_STEPS.length - 1 && (
                <span className="text-slate-300 text-lg leading-none" aria-hidden>
                  ←
                </span>
              )}
            </div>
          )
        })}
      </div>
      {laterStage && (
        <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
          اكتملت مراحل التشغيل حتى النقل. المرحلة الحالية:{' '}
          <span className="font-semibold">{getDetailStageLabel(current)}</span>
        </p>
      )}
      {current === 'cancelled' && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-md px-3 py-2">
          الشحنة ملغاة — المرحلة المعروضة أعلاه للمرجع فقط.
        </p>
      )}
    </div>
  )
}
