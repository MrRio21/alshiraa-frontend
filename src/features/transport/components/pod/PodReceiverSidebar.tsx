import { useFormContext } from 'react-hook-form'
import { Label } from '@/components/ui/label'
import type { TransportPodFormInput } from '../../schemas/transportPod.schema'
import type { TransportPod } from '../../types/transportPod.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import { resolveReceiverDisplay } from '../../utils/podReceiver.helpers'
import { t } from '@/i18n/t'

function Fact({ label, value, dir }: { label: string; value: string; dir?: 'ltr' }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-slate-400">{label}</p>
      <p
        className={`mt-0.5 break-all text-sm font-medium text-slate-900 sm:truncate ${dir === 'ltr' ? 'font-mono' : ''}`}
        dir={dir}
        title={value}
      >
        {value}
      </p>
    </div>
  )
}

interface PodReceiverSidebarProps {
  trip: TransportTrip
  pod?: TransportPod | null
  /** When true, render editable fields bound to the parent RHF form. */
  editable?: boolean
  formId?: string
}

/** Fixed receiver sidebar — visible for the whole POD lifecycle, not only after delivery. */
export function PodReceiverSidebar({
  trip,
  pod,
  editable = false,
  formId = 'pod-receiver',
}: PodReceiverSidebarProps) {
  const display = resolveReceiverDisplay(trip, pod)

  return (
    <aside className="border-t border-slate-100 bg-slate-50/60 px-4 py-3 lg:sticky lg:top-0 lg:self-start lg:border-t-0 lg:border-s lg:bg-transparent">
      <h3 className="text-sm font-semibold text-slate-900">{t('بيانات المستلم')}</h3>
      <p className="mt-0.5 text-[11px] text-slate-400">{t('ظاهرة طوال دورة الرحلة')}</p>

      {editable ? (
        <PodReceiverEditFields formId={formId} />
      ) : (
        <div className="mt-3 space-y-3">
          <Fact label={t('اسم المستلم')} value={display.name || '—'} />
          <Fact label={t('الهاتف')} value={display.phone || '—'} dir="ltr" />
          <Fact label={t('المسمى الوظيفي')} value={display.jobTitle || '—'} />
        </div>
      )}
    </aside>
  )
}

function PodReceiverEditFields({ formId }: { formId: string }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<TransportPodFormInput>()
  const fieldId = (name: string) => `${formId}-sidebar-${name}`

  return (
    <div className="mt-3 space-y-2.5">
      <div className="space-y-1">
        <Label htmlFor={fieldId('receiver_name')} className="text-xs text-slate-600">
          
          {t('اسم المستلم')}
        </Label>
        <input
          id={fieldId('receiver_name')}
          className="input h-9"
          placeholder={t('اختياري')}
          {...register('receiver_name')}
        />
        {errors.receiver_name && (
          <p className="text-xs text-red-500">{errors.receiver_name.message}</p>
        )}
      </div>
      <div className="space-y-1">
        <Label htmlFor={fieldId('receiver_phone')} className="text-xs text-slate-600">
          
          {t('الهاتف')}
        </Label>
        <input
          id={fieldId('receiver_phone')}
          className="input h-9"
          dir="ltr"
          placeholder={t('اختياري')}
          {...register('receiver_phone')}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={fieldId('receiver_job_title')} className="text-xs text-slate-600">
          
          {t('المسمى الوظيفي')}
        </Label>
        <input
          id={fieldId('receiver_job_title')}
          className="input h-9"
          placeholder={t('اختياري')}
          {...register('receiver_job_title')}
        />
      </div>
    </div>
  )
}
