import { useEffect, useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { ContainerReturnEirField } from './ContainerReturnEirField'
import { RepresentativeStepHeader } from './RepresentativeStepHeader'
import { useFollowUpDeliveryOrder } from '../../hooks/useFollowUp'
import {
  followUpMutationError,
  useFollowUpUpdateDeliveryOrder,
} from '../../hooks/useFollowUpMutations'
import { useContainerReturnEir } from '../../hooks/useContainerReturnEir'
import type { Shipment } from '../../types/shipment.type'
import type { RepresentativeStepState } from '../../utils/representativeQueue'
import { toDateInputValue } from '../../utils/followUpWorkspace'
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
  const eir = useContainerReturnEir(shipment.id)
  const { data: dedicatedDo } = useFollowUpDeliveryOrder(shipment.id)
  const { mutate: saveDate, isPending } = useFollowUpUpdateDeliveryOrder(shipment.id)
  const savedDate = toDateInputValue(
    dedicatedDo?.container_return_date ?? shipment.container_return_date
  )
  const [returnDate, setReturnDate] = useState(savedDate)
  const [dateError, setDateError] = useState<string | null>(null)

  useEffect(() => {
    setReturnDate(savedDate)
  }, [savedDate])

  const submitDate = () => {
    setDateError(null)
    if (!returnDate) {
      setDateError(t('أدخل التاريخ المكتوب في ورقة الرجوع'))
      return
    }
    saveDate(
      { container_return_date: returnDate },
      {
        onError: (error) => {
          setDateError(followUpMutationError(error, t('فشل حفظ تاريخ ورقة الرجوع')))
        },
      }
    )
  }

  return (
    <section id="do-eir" className="card space-y-2 p-3">
      <RepresentativeStepHeader
        step={3}
        title={t('صورة رجوع الحاوية (EIR)')}
        state={stepState}
        description={t('بعد ربط إذن التسليم أرفق صورة الرجوع ثم اكتب التاريخ الظاهر على الورقة.')}
      />

      {!linked ? (
        <p className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
          
          {t('اربط إذن التسليم في الخطوة 2 أولاً، ثم أرفق صورة رجوع الحاوية.')}
        </p>
      ) : (
        <>
          {stepState === 'current' && (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950">
              
              {t('إذن التسليم مربوط، أرفق صورة رجوع الحاوية لإكمال المهمة.')}
            </p>
          )}
          <ContainerReturnEirField shipmentId={shipment.id} canAttach={canAttach} hideLabel />
          {eir.hasImage ? (
            <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 md:grid-cols-[minmax(0,16rem)_auto] md:items-end">
              <div className="min-w-0">
                <Label>{t('تاريخ ورقة الرجوع')}</Label>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {t('التاريخ المكتوب على ورقة EIR، وليس تاريخ الرفع.')}
                </p>
                <input
                  type="date"
                  className="input mt-1 w-full min-w-0 max-w-full py-2"
                  value={returnDate}
                  disabled={!canWriteDate}
                  onChange={(event) => setReturnDate(event.target.value)}
                />
              </div>
              {canWriteDate ? (
                <Button
                  type="button"
                  className="btn-primary btn-sm w-full md:w-auto"
                  disabled={isPending}
                  onClick={submitDate}
                >
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {t('حفظ التاريخ')}
                </Button>
              ) : null}
              {dateError ? <p className="text-xs text-red-600 md:col-span-2">{dateError}</p> : null}
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}
