import { useState } from 'react'

import { Loader2, RefreshCw } from 'lucide-react'

import { Can } from '@/components/shared/Can'

import { Button } from '@/components/ui/button'

import { Label } from '@/components/ui/label'

import {

  useShipmentStageHistory,

  useTransferShipmentStage,

} from '../../hooks/useClearanceWorkflow'

import { getRequirementLabel } from '../../utils/clearanceWorkflowLabels'

import { STAGE_LABELS } from '../../utils/shipmentLabels'

import { getApprovedNextStages } from '../../utils/shipmentWorkflow'

import type { Shipment, ShipmentStage } from '../../types/shipment.type'



interface ShipmentStageSectionProps {

  shipment: Shipment

  enabled?: boolean

  /** Hide the generic transfer form when Operation → Entry is handled on Overview. */

  hideTransfer?: boolean

}



export function ShipmentStageSection({

  shipment,

  enabled = true,

  hideTransfer = false,

}: ShipmentStageSectionProps) {

  const approved = getApprovedNextStages(shipment.current_stage)

  const defaultNext = approved[0] ?? ''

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



  const targets = [...approved]

  if (shipment.current_stage !== 'cancelled' && shipment.current_stage !== 'closed') {

    if (!targets.includes('cancelled')) targets.push('cancelled')

  }



  return (

    <div className="card p-6 space-y-4">

      <div className="flex items-center justify-between gap-4">

        <div>

          <h2 className="font-semibold text-slate-800">المرحلة الحالية</h2>

          <span className="badge badge-secondary mt-2 inline-block">

            {STAGE_LABELS[shipment.current_stage] ?? shipment.current_stage}

          </span>

        </div>

      </div>



      {shipment.current_stage === 'entry' && (

        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm">

          <p className="text-slate-500">مسؤول خدمة العملاء التالي</p>

          <p className="font-medium text-slate-800">

            {shipment.client_follow_up_user?.name ?? '— غير معيّن على العميل'}

          </p>

          <p className="text-xs text-slate-400 mt-1">

            يُعيَّن تلقائياً من client_follow_up_user_id عند النقل إلى المتابعة. رقم البيان مطلوب.

          </p>

        </div>

      )}



      <Can permission="shipment-stages.transfer">

        {!hideTransfer && targets.length > 0 && (

          <div className="border-t border-slate-100 pt-4 space-y-3">

            <h3 className="text-sm font-medium text-slate-700">نقل المرحلة</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

              <div>

                <Label htmlFor="to_stage">إلى مرحلة</Label>

                <select

                  id="to_stage"

                  className="input w-full mt-1"

                  value={toStage}

                  onChange={(e) => setToStage(e.target.value as ShipmentStage | '')}

                >

                  <option value="">— اختر المرحلة —</option>

                  {targets.map((stage) => (

                    <option key={stage} value={stage}>

                      {stage === 'follow_up'

                        ? 'إكمال الإدخال → خدمة العملاء'

                        : stage === 'transport'

                          ? 'نقل إلى النقل'

                          : STAGE_LABELS[stage]}

                    </option>

                  ))}

                </select>

              </div>

              <div>

                <Label htmlFor="stage_notes">ملاحظات</Label>

                <input

                  id="stage_notes"

                  className="input w-full mt-1"

                  value={notes}

                  onChange={(e) => setNotes(e.target.value)}

                  placeholder="اختياري"

                />

              </div>

            </div>



            {isCompleteEntry && !shipment.bayan_number?.trim() && (

              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-md p-2">

                رقم البيان مطلوب قبل إكمال الإدخال.

              </p>

            )}



            {isTransferToTransport && (

              <p className="text-xs text-slate-500">

                النقل إلى قسم النقل يدوي فقط ولا ينشئ أمر نقل تلقائياً. استخدم تبويب جاهزية النقل

                عندما تكون الشحنة جاهزة.

              </p>

            )}



            <Can permission="shipment-stages.override-requirements">

              <label className="flex items-center gap-2 text-sm text-slate-600">

                <input

                  type="checkbox"

                  checked={useOverride}

                  onChange={(e) => setUseOverride(e.target.checked)}

                />

                تجاوز المتطلبات الناقصة

              </label>

            </Can>

            <Button

              type="button"

              className="btn-primary"

              disabled={!toStage || isPending || isTransferToTransport}

              onClick={handleTransfer}

            >

              {isPending ? (

                <Loader2 className="w-4 h-4 animate-spin" />

              ) : (

                <RefreshCw className="w-4 h-4" />

              )}

              {isCompleteEntry ? 'إكمال الإدخال' : 'نقل المرحلة'}

            </Button>

            {isTransferToTransport && (

              <p className="text-xs text-slate-400">

                استخدم زر «نقل إلى النقل» في تبويب جاهزية النقل عندما تكون النتيجة READY.

              </p>

            )}

          </div>

        )}

      </Can>



      <Can permission="shipment-stages.index">

        <div className="border-t border-slate-100 pt-4">

          <h3 className="text-sm font-medium text-slate-700 mb-2">سجل المراحل</h3>

          {historyLoading ? (

            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />

          ) : !history?.length ? (

            <p className="text-sm text-slate-500">لا يوجد سجل بعد</p>

          ) : (

            <ul className="space-y-2 text-sm">

              {history.map((log) => (

                <li key={log.id} className="border border-slate-100 rounded-md p-3">

                  <div className="flex flex-wrap gap-2">

                    <span className="badge badge-secondary">

                      {log.from_stage

                        ? STAGE_LABELS[log.from_stage as ShipmentStage] ?? log.from_stage

                        : '—'}

                    </span>

                    <span>←</span>

                    <span className="badge badge-primary">

                      {STAGE_LABELS[log.to_stage as ShipmentStage] ?? log.to_stage}

                    </span>

                    {log.used_override && (

                      <span className="badge bg-amber-100 text-amber-800">تجاوز</span>

                    )}

                  </div>

                  <p className="text-slate-500 mt-1">

                    {log.changed_by_user?.name ?? '—'} ·{' '}

                    {log.created_at ? new Date(log.created_at).toLocaleString('ar-SA') : '—'}

                  </p>

                  {log.missing_requirement_codes?.length > 0 && (

                    <p className="text-amber-700 mt-1">

                      متطلبات: {log.missing_requirement_codes.map(getRequirementLabel).join('، ')}

                    </p>

                  )}

                  {log.notes && <p className="text-slate-600 mt-1">{log.notes}</p>}

                </li>

              ))}

            </ul>

          )}

        </div>

      </Can>

    </div>

  )

}

