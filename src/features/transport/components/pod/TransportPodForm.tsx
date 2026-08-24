import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Label } from '@/components/ui/label'
import {
  transportPodFormSchema,
  type TransportPodFormInput,
  type TransportPodFormValues,
} from '../../schemas/transportPod.schema'
import {
  createPodFormDefaults,
  podFormToPayload,
  podToFormDefaults,
} from '../../utils/transportPod.helpers'
import {
  getPodDeliveryStatusLabel,
  TRANSPORT_POD_DELIVERY_STATUS_OPTIONS,
} from '../../constants/transportPod.constants'
import type { TransportPod } from '../../types/transportPod.type'
import { nullableNumber } from '../shared/formUtils'

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

interface TransportPodFormProps {
  mode: 'create' | 'edit'
  pod?: TransportPod
  actualDeliveryAt?: string | null
  disabled?: boolean
  formId: string
  onSubmit: (payload: ReturnType<typeof podFormToPayload>) => void
}

export function TransportPodForm({
  mode,
  pod,
  actualDeliveryAt,
  disabled = false,
  formId,
  onSubmit,
}: TransportPodFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TransportPodFormInput, unknown, TransportPodFormValues>({
    resolver: zodResolver(transportPodFormSchema),
    defaultValues: pod
      ? podToFormDefaults(pod)
      : createPodFormDefaults(actualDeliveryAt),
  })

  useEffect(() => {
    reset(pod ? podToFormDefaults(pod) : createPodFormDefaults(actualDeliveryAt))
  }, [pod, actualDeliveryAt, reset])

  return (
    <form
      id={formId}
      onSubmit={handleSubmit((values) => onSubmit(podFormToPayload(values)))}
      className="space-y-6"
      noValidate
    >
      <fieldset disabled={disabled} className="space-y-6 disabled:opacity-60">
        <section className="space-y-4">
          <h3 className="font-medium text-slate-800">بيانات المستلم</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="receiver_name">اسم المستلم *</Label>
              <input id="receiver_name" className="input" {...register('receiver_name')} />
              {errors.receiver_name && (
                <p className="text-sm text-red-500">{errors.receiver_name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="receiver_phone">هاتف المستلم</Label>
              <input
                id="receiver_phone"
                className="input"
                dir="ltr"
                {...register('receiver_phone')}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="receiver_job_title">المسمى الوظيفي</Label>
              <input id="receiver_job_title" className="input" {...register('receiver_job_title')} />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="font-medium text-slate-800">بيانات التسليم</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="delivered_at">وقت التسليم</Label>
              <input
                id="delivered_at"
                type="datetime-local"
                className="input"
                {...register('delivered_at')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="delivery_status">حالة التسليم</Label>
              {mode === 'edit' && pod ? (
                <p className="text-sm text-slate-600">
                  {getPodDeliveryStatusLabel(pod.delivery_status, pod.delivery_status_label)}
                </p>
              ) : null}
              <select id="delivery_status" className={selectClassName} {...register('delivery_status')}>
                {TRANSPORT_POD_DELIVERY_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="delivered_quantity">الكمية المسلّمة</Label>
              <input
                id="delivered_quantity"
                type="number"
                step="0.01"
                className="input"
                {...register('delivered_quantity', nullableNumber)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shortage_quantity">كمية النقص</Label>
              <input
                id="shortage_quantity"
                type="number"
                step="0.01"
                className="input"
                {...register('shortage_quantity', nullableNumber)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="notes">ملاحظات</Label>
              <textarea id="notes" className="input min-h-[80px]" {...register('notes')} />
            </div>
          </div>
        </section>
      </fieldset>
    </form>
  )
}
