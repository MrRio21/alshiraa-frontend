import { useState } from 'react'
import { ArrowLeft, GitBranch, Loader2, RefreshCw } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  useShipmentStageHistory,
  useTransferShipmentStage,
} from '../../hooks/useClearanceWorkflow'
import { getRequirementLabel } from '../../utils/clearanceWorkflowLabels'
import { STAGE_COLORS } from '../../utils/shipmentLabels'
import {
  getDetailStageLabel,
  getResponsibleDepartmentLabel,
} from '../../utils/shipmentDetailPresentation'
import { getApprovedNextStages } from '../../utils/shipmentWorkflow'
import { FINANCE_CLOSE_SHIPMENT_PERMISSION } from '../../utils/shipmentFinanceHandoff'
import { formatShipmentDateTime } from '../../utils/shipmentTableConstants'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'
import { DetailNotice, DetailPanel } from '../detail/DetailLayout'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'

interface ShipmentStageSectionProps {
  shipment: Shipment
  enabled?: boolean
  /** Hide the generic transfer form when Operation → Entry is handled on Overview. */
  hideTransfer?: boolean
}

function stageOptionLabel(stage: ShipmentStage): string {
  if (stage === 'follow_up') return t('إكمال الإدخال → خدمة العملاء')
  if (stage === 'transport') return t('نقل إلى النقل')
  if (stage === 'closure') return t('تسليم للحسابات')
  if (stage === 'closed') return t('إغلاق الشحنة')
  return getDetailStageLabel(stage)
}

export function ShipmentStageSection({
  shipment,
  enabled = true,
  hideTransfer = false,
}: ShipmentStageSectionProps) {
  const approved = getApprovedNextStages(shipment.current_stage)
  const canClose = useAuthStore((state) =>
    state.hasPermission(FINANCE_CLOSE_SHIPMENT_PERMISSION)
  )
  const defaultNext = (approved.filter((stage) => stage !== 'closed' || canClose)[0] ?? '') as ShipmentStage | ''
  const [toStage, setToStage] = useState<ShipmentStage | ''>(defaultNext)
  const [notes, setNotes] = useState('')
  const [useOverride, setUseOverride] = useState(false)

  const { data: history, isLoading: historyLoading } = useShipmentStageHistory(
    shipment.id,
    enabled
  )
  const { mutate: transfer, isPending } = useTransferShipmentStage(shipment.id)

  const isCompleteEntry = shipment.current_stage === 'entry' && toStage === 'follow_up'
  const isTransferToTransport = toStage === 'transport'
  const isHandOffToAccounts = toStage === 'closure'
  const isFinanceClose = toStage === 'closed'
  const stageColors = STAGE_COLORS[shipment.current_stage] ?? {
    bg: 'bg-slate-100',
    text: 'text-slate-800',
  }

  const handleTransfer = () => {
    if (!toStage) return
    transfer(
      {
        to_stage: toStage,
        notes: notes || null,
        use_override: useOverride,
      },
      {
        onSuccess: () => {
          setNotes('')
          setUseOverride(false)
        },
      }
    )
  }

  const targets = approved.filter((stage) => stage !== 'closed' || canClose)
  if (shipment.current_stage !== 'cancelled' && shipment.current_stage !== 'closed' && shipment.current_stage !== 'settled') {
    if (!targets.includes('cancelled')) targets.push('cancelled')
  }

  return (
    <DetailPanel
      compact
      title={t('المرحلة الحالية')}
      action={
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${stageColors.bg} ${stageColors.text}`}
        >
          {getDetailStageLabel(shipment.current_stage)}
        </span>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(11rem,14rem)_minmax(0,1fr)]">
          <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2">
            <div className="flex items-center gap-1.5 text-slate-500">
              <GitBranch className="h-3.5 w-3.5" />
              <p className="text-[11px] font-medium">{t('المرحلة النشطة')}</p>
            </div>
            <p className={`mt-1 text-sm font-bold ${stageColors.text}`}>
              {getDetailStageLabel(shipment.current_stage)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              
              {t('القسم:')} {getResponsibleDepartmentLabel(shipment.current_stage)}
            </p>
            {shipment.current_stage === 'entry' ? (
              <div className="mt-2 border-t border-slate-200 pt-2">
                <p className="text-[11px] font-medium text-slate-500">{t('مسؤول خدمة العملاء التالي')}</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-800">
                  {shipment.client_follow_up_user?.name ?? t('— غير معيّن على العميل')}
                </p>
              </div>
            ) : null}
          </div>

          <Can permission="shipment-stages.transfer">
            {!hideTransfer && targets.length > 0 ? (
              <div className="space-y-2">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <div>
                    <Label htmlFor="to_stage">{t('إلى مرحلة')}</Label>
                    <select
                      id="to_stage"
                      className="input mt-1 w-full"
                      value={toStage}
                      onChange={(e) => setToStage(e.target.value as ShipmentStage | '')}
                    >
                      <option value="">{t('— اختر المرحلة —')}</option>
                      {targets.map((stage) => (
                        <option key={stage} value={stage}>
                          {stageOptionLabel(stage)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="stage_notes">{t('ملاحظات')}</Label>
                    <input
                      id="stage_notes"
                      className="input mt-1 w-full"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={t('اختياري')}
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      className="btn-primary btn-sm w-full"
                      disabled={!toStage || isPending || isTransferToTransport}
                      onClick={handleTransfer}
                    >
                      {isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      {isCompleteEntry
                        ? t('إكمال الإدخال')
                        : isHandOffToAccounts
                          ? t('تسليم للحسابات')
                          : isFinanceClose
                            ? t('إغلاق الشحنة')
                            : t('نقل المرحلة')}
                    </Button>
                  </div>
                </div>

                {isCompleteEntry && !shipment.bayan_number?.trim() && (
                  <DetailNotice tone="amber">{t('رقم البيان مطلوب قبل إكمال الإدخال.')}</DetailNotice>
                )}

                {isTransferToTransport && (
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    
                    {t('استخدم زر «نقل إلى النقل» في تبويب جاهزية النقل عندما تكون النتيجة READY.')}
                  </p>
                )}

                {shipment.current_stage === 'closure' ? (
                  <DetailNotice tone="slate">
                    {t('الحسابات تصدر الفاتورة من لوحة الفوترة ثم تغلق الشحنة.')}
                  </DetailNotice>
                ) : null}

                <Can permission="shipment-stages.override-requirements">
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={useOverride}
                      onChange={(e) => setUseOverride(e.target.checked)}
                    />
                    
                    {t('تجاوز المتطلبات الناقصة')}
                  </label>
                </Can>
              </div>
            ) : null}
          </Can>
        </div>

        <Can permission="shipment-stages.index">
          <div className="border-t border-slate-100 pt-2.5">
            <h3 className="mb-2 text-xs font-semibold text-slate-700">{t('سجل المراحل')}</h3>
            {historyLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            ) : !history?.length ? (
              <p className="text-sm text-slate-500">{t('لا يوجد سجل بعد')}</p>
            ) : (
              <ol className="max-h-40 space-y-0 overflow-y-auto">
                {history.map((log, index) => {
                  const fromLabel = log.from_stage
                    ? getDetailStageLabel(log.from_stage as ShipmentStage)
                    : '—'
                  const toLabel = getDetailStageLabel(log.to_stage as ShipmentStage)
                  const isLast = index === history.length - 1
                  return (
                    <li key={log.id} className="relative pe-5">
                      {!isLast ? (
                        <span
                          className="absolute top-3 bottom-0 right-[5px] w-px bg-slate-200"
                          aria-hidden
                        />
                      ) : null}
                      <span
                        className="absolute end-0 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-navy-600"
                        aria-hidden
                      />
                      <div className="mb-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5">
                        <div className="flex flex-wrap items-center gap-1 text-xs">
                          <span className="font-medium text-slate-600">{fromLabel}</span>
                          <ArrowLeft className="h-3 w-3 text-slate-400" />
                          <span className="font-semibold text-slate-800">{toLabel}</span>
                          {log.used_override ? (
                            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                              
                              {t('تجاوز')}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {log.changed_by_user?.name ?? '—'}
                          {' · '}
                          {formatShipmentDateTime(log.created_at)}
                        </p>
                        {log.missing_requirement_codes?.length > 0 ? (
                          <p className="mt-0.5 text-[11px] text-amber-700">
                            
                            {t('متطلبات:')} {log.missing_requirement_codes.map(getRequirementLabel).join('، ')}
                          </p>
                        ) : null}
                        {log.notes ? (
                          <p className="mt-0.5 text-[11px] text-slate-600">{log.notes}</p>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
        </Can>
      </div>
    </DetailPanel>
  )
}
