import { ContainerReturnEirField } from './ContainerReturnEirField'
import { RepresentativeStepHeader } from './RepresentativeStepHeader'
import type { RepresentativeStepState } from '../../utils/representativeQueue'
import { t } from '@/i18n/t'

interface RepresentativeEirCardProps {
  shipmentId: number
  canAttach: boolean
  linked: boolean
  stepState: RepresentativeStepState
}

export function RepresentativeEirCard({
  shipmentId,
  canAttach,
  linked,
  stepState,
}: RepresentativeEirCardProps) {
  return (
    <section id="do-eir" className="card space-y-3 p-4">
      <RepresentativeStepHeader
        step={3}
        title={t('صورة رجوع الحاوية (EIR)')}
        state={stepState}
        description={t('بعد ربط إذن التسليم أرفق صورة الرجوع لإكمال المهمة.')}
      />

      {!linked ? (
        <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
          
          {t('اربط إذن التسليم في الخطوة 2 أولاً، ثم أرفق صورة رجوع الحاوية.')}
        </p>
      ) : (
        <>
          {stepState === 'current' && (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              
              {t('إذن التسليم مربوط، أرفق صورة رجوع الحاوية لإكمال المهمة.')}
            </p>
          )}
          <ContainerReturnEirField shipmentId={shipmentId} canAttach={canAttach} hideLabel />
        </>
      )}
    </section>
  )
}
