import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { ContainerReturnEirField } from './ContainerReturnEirField'
import { RepresentativeStepHeader } from './RepresentativeStepHeader'
import { useFollowUpDeliveryOrder } from '../../hooks/useFollowUp'
import {
  followUpMutationError,
  useUpdateContainerReturnDate,
} from '../../hooks/useFollowUpMutations'
import type { Shipment } from '../../types/shipment.type'
import type { RepresentativeStepState } from '../../utils/representativeQueue'
import { resolveRepresentativeReturnDate } from '../../utils/followUpWorkspace'
import { useContainers } from '../../hooks/useContainers'
import { t } from '@/i18n/t'

interface RepresentativeEirCardProps {
  shipment: Shipment
  canAttach: boolean
  canWriteDate: boolean
  linked: boolean
  stepState: RepresentativeStepState
}

export function RepresentativeEirCard({
  shipment,
  canAttach,
  canWriteDate,
  linked,
  stepState,
}: RepresentativeEirCardProps) {
  const { data: dedicatedDo } = useFollowUpDeliveryOrder(shipment.id)
  const { data: containers = [] } = useContainers(shipment.id)
  const { mutate: saveDate, isPending } = useUpdateContainerReturnDate(shipment.id)
  const savedDate = resolveRepresentativeReturnDate({
    deliveryOrderDate: dedicatedDo?.container_return_date,
    shipmentDate: shipment.container_return_date,
    containers,
  })
  const [editedDate, setEditedDate] = useState<string | null>(null)
  const [persistedDate, setPersistedDate] = useState<string | null>(null)
  const [dateError, setDateError] = useState<string | null>(null)
  const returnDate = editedDate ?? persistedDate ?? savedDate

  const submitDate = (nextDate: string) => {
    setDateError(null)
    setEditedDate(nextDate)
    if (!nextDate || nextDate === (persistedDate ?? savedDate)) return
    saveDate(nextDate, {
      onSuccess: () => {
        setPersistedDate(nextDate)
        setEditedDate(null)
      },
      onError: (error) => {
        setDateError(followUpMutationError(error, t('فشل حفظ تاريخ ورقة الرجوع')))
      },
    })
  }

  return (
    <section id="do-eir" className="card space-y-2 p-3">
      <RepresentativeStepHeader
        step={3}
        title={t('صورة رجوع الحاوية (EIR)')}
        state={stepState}
        description={t('بعد ربط إذن التسليم أرفق صورة الرجوع وأدخل موعد رجوع الحاوية الظاهر على الورقة.')}
      />

      {!linked ? (
        <p className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
          
          {t('اربط إذن التسليم في الخطوة 2 أولاً، ثم أرفق صورة رجوع الحاوية.')}
        </p>
      ) : (
        <>
          {stepState === 'current' && (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950">
              
              {t('إذن التسليم مربوط. أرفق صورة الرجوع وأدخل موعد رجوع الحاوية لإكمال المهمة.')}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:items-start">
            <ContainerReturnEirField shipmentId={shipment.id} canAttach={canAttach} hideLabel />
            <div className="min-w-0 space-y-2">
              <div>
                <Label htmlFor="eir-container-return-deadline">{t('موعد رجوع الحاوية')}</Label>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {t('التاريخ المكتوب على ورقة الرجوع. منه يُحسب الموعد في موديول التمديدات.')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="eir-container-return-deadline"
                  type="date"
                  className="input w-[10.5rem] max-w-full py-1.5 text-sm"
                  value={returnDate}
                  disabled={!canWriteDate}
                  onChange={(event) => submitDate(event.target.value)}
                />
                {isPending ? <Loader2 className="h-4 w-4 animate-spin text-slate-400" /> : null}
              </div>
              {dateError ? <p className="text-xs text-red-600">{dateError}</p> : null}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
