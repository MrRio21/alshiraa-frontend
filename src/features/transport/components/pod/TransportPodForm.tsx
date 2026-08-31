import { forwardRef, useEffect, useImperativeHandle } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Label } from '@/components/ui/label'
import {
  transportPodFormSchema,
  type TransportPodFormInput,
  type TransportPodFormValues,
} from '../../schemas/transportPod.schema'
import { podFormToPayload, podToFormDefaults } from '../../utils/transportPod.helpers'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { TRANSPORT_POD_DELIVERY_STATUS_OPTIONS } from '../../constants/transportPod.constants'
import type { CreateTransportPodPayload, TransportPod } from '../../types/transportPod.type'
import { nullableNumber, selectClassName } from '../shared/formUtils'

export interface TransportPodFormHandle {
  getPayload: () => CreateTransportPodPayload | null
}

interface TransportPodFormProps {
  pod: TransportPod
  disabled?: boolean
  formId: string
  serverError?: string | null
  serverFieldErrors?: Record<string, string[]> | null
  onSubmit: (payload: CreateTransportPodPayload) => void
}

export const TransportPodForm = forwardRef<TransportPodFormHandle, TransportPodFormProps>(
  function TransportPodForm(
    { pod, disabled = false, formId, serverError, serverFieldErrors, onSubmit },
    ref
  ) {
    const {
      register,
      handleSubmit,
      control,
      reset,
      setError,
      getValues,
      formState: { errors },
    } = useForm<TransportPodFormInput, unknown, TransportPodFormValues>({
      resolver: zodResolver(transportPodFormSchema),
      defaultValues: podToFormDefaults(pod),
    })

    const deliveryStatus = useWatch({ control, name: 'delivery_status' })
    const showShortage = deliveryStatus === 'partial'
    const showDamaged = deliveryStatus === 'partial' || deliveryStatus === 'rejected'
    const showNotesHint = deliveryStatus === 'partial' || deliveryStatus === 'rejected'
    const fieldId = (name: string) => `${formId}-${name}`

    useEffect(() => {
      reset(podToFormDefaults(pod))
    }, [pod, reset])

    useEffect(() => {
      if (serverFieldErrors) {
        applyServerValidationErrors(serverFieldErrors, setError)
      }
    }, [serverFieldErrors, setError])

    useImperativeHandle(ref, () => ({
      getPayload: () => {
        const parsed = transportPodFormSchema.safeParse(getValues())
        if (!parsed.success) return null
        return podFormToPayload(parsed.data)
      },
    }))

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
                <Label htmlFor={fieldId('receiver_name')}>اسم المستلم</Label>
                <input
                  id={fieldId('receiver_name')}
                  className="input"
                  {...register('receiver_name')}
                />
                {errors.receiver_name && (
                  <p className="text-sm text-red-500">{errors.receiver_name.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor={fieldId('receiver_phone')}>هاتف المستلم</Label>
                <input
                  id={fieldId('receiver_phone')}
                  className="input"
                  dir="ltr"
                  {...register('receiver_phone')}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor={fieldId('receiver_job_title')}>المسمى الوظيفي</Label>
                <input
                  id={fieldId('receiver_job_title')}
                  className="input"
                  {...register('receiver_job_title')}
                />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h3 className="font-medium text-slate-800">بيانات التسليم</h3>
              <p className="text-xs text-slate-500 mt-1">
                حالة التسليم هنا تصف الشحنة عند التسليم، وليست حالة الرحلة.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor={fieldId('delivered_at')}>وقت التسليم</Label>
                <input
                  id={fieldId('delivered_at')}
                  type="datetime-local"
                  className="input"
                  {...register('delivered_at')}
                />
                {errors.delivered_at && (
                  <p className="text-sm text-red-500">{errors.delivered_at.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor={fieldId('delivery_status')}>حالة التسليم</Label>
                <select
                  id={fieldId('delivery_status')}
                  className={selectClassName}
                  {...register('delivery_status')}
                >
                  {TRANSPORT_POD_DELIVERY_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                {errors.delivery_status && (
                  <p className="text-sm text-red-500">{errors.delivery_status.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor={fieldId('delivered_quantity')}>الكمية المسلّمة</Label>
                <input
                  id={fieldId('delivered_quantity')}
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  {...register('delivered_quantity', nullableNumber)}
                />
                {errors.delivered_quantity && (
                  <p className="text-sm text-red-500">{errors.delivered_quantity.message}</p>
                )}
              </div>
              {showShortage && (
                <div className="space-y-2">
                  <Label htmlFor={fieldId('shortage_quantity')}>كمية النقص</Label>
                  <input
                    id={fieldId('shortage_quantity')}
                    type="number"
                    step="0.01"
                    min="0"
                    className="input"
                    {...register('shortage_quantity', nullableNumber)}
                  />
                  {errors.shortage_quantity && (
                    <p className="text-sm text-red-500">{errors.shortage_quantity.message}</p>
                  )}
                </div>
              )}
              {showDamaged && (
                <div className="space-y-2">
                  <Label htmlFor={fieldId('damaged_quantity')}>الكمية التالفة</Label>
                  <input
                    id={fieldId('damaged_quantity')}
                    type="number"
                    step="0.01"
                    min="0"
                    className="input"
                    {...register('damaged_quantity', nullableNumber)}
                  />
                  {errors.damaged_quantity && (
                    <p className="text-sm text-red-500">{errors.damaged_quantity.message}</p>
                  )}
                </div>
              )}
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor={fieldId('notes')}>ملاحظات</Label>
                <textarea
                  id={fieldId('notes')}
                  className="input min-h-[80px]"
                  {...register('notes')}
                />
                {showNotesHint && (
                  <p className="text-xs text-slate-500">
                    {deliveryStatus === 'rejected'
                      ? 'ملاحظات سبب الرفض مطلوبة عند الاعتماد.'
                      : 'التسليم الجزئي يتطلب كمية نقص أو ملاحظات عند الاعتماد.'}
                  </p>
                )}
                {errors.notes && <p className="text-sm text-red-500">{errors.notes.message}</p>}
              </div>
            </div>
          </section>
        </fieldset>

        {serverError && (
          <p className="text-sm text-red-600 bg-red-50 rounded-md px-3 py-2">{serverError}</p>
        )}
      </form>
    )
  }
)

TransportPodForm.displayName = 'TransportPodForm'
