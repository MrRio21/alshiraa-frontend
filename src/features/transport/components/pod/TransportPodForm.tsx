import { DateInput } from '@/components/ui/date-input'
import { forwardRef, useEffect, useImperativeHandle, type FormEvent, type ReactNode } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown } from 'lucide-react'
import { Label } from '@/components/ui/label'
import {
  transportPodFormSchema,
  type TransportPodFormInput,
  type TransportPodFormValues,
} from '../../schemas/transportPod.schema'
import {
  podFormToPayload,
  podToFormDefaults,
  type PodFormPrefillContext,
} from '../../utils/transportPod.helpers'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { TRANSPORT_POD_DELIVERY_STATUS_OPTIONS } from '../../constants/transportPod.constants'
import type { CreateTransportPodPayload, TransportPod } from '../../types/transportPod.type'
import { nullableNumber } from '../shared/formUtils'
import { t } from '@/i18n/t'

export interface TransportPodFormHandle {
  getPayload: () => CreateTransportPodPayload | null
}

interface TransportPodFormProps {
  pod: TransportPod
  disabled?: boolean
  formId: string
  prefill?: PodFormPrefillContext
  serverError?: string | null
  serverFieldErrors?: Record<string, string[]> | null
  onSubmit?: (payload: CreateTransportPodPayload) => void
  /** Render prop: wrap delivery fields + sidebar inside the same form context. */
  children?: (deliveryFields: ReactNode) => ReactNode
}

export const TransportPodForm = forwardRef<TransportPodFormHandle, TransportPodFormProps>(
  function TransportPodForm(
    {
      pod,
      disabled = false,
      formId,
      prefill,
      serverError,
      serverFieldErrors,
      onSubmit,
      children,
    },
    ref
  ) {
    const methods = useForm<TransportPodFormInput, unknown, TransportPodFormValues>({
      resolver: zodResolver(transportPodFormSchema),
      defaultValues: podToFormDefaults(pod, prefill),
    })

    const {
      register,
      handleSubmit,
      control,
      reset,
      setError,
      getValues,
      formState: { errors },
    } = methods

    const deliveryStatus = useWatch({ control, name: 'delivery_status' })
    const showShortage = deliveryStatus === 'partial'
    const showDamaged = deliveryStatus === 'partial' || deliveryStatus === 'rejected'
    const showNotesHint = deliveryStatus === 'partial' || deliveryStatus === 'rejected'
    const fieldId = (name: string) => `${formId}-${name}`

    useEffect(() => {
      reset(podToFormDefaults(pod, prefill))
    }, [pod, prefill, reset])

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

    const submitHandler = onSubmit
      ? handleSubmit((values) => onSubmit(podFormToPayload(values)))
      : (event: FormEvent) => event.preventDefault()

    const deliveryFields = (
      <fieldset disabled={disabled} className="space-y-3 disabled:opacity-60">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="min-w-0 space-y-1">
            <Label htmlFor={fieldId('delivered_at')} className="text-xs text-slate-600">
              
              {t('وقت التسليم')}
            </Label>
            <DateInput
              id={fieldId('delivered_at')}
              type="datetime-local"
              className="input h-9 min-w-0 py-0"
              {...register('delivered_at')}
            />
            {errors.delivered_at && (
              <p className="text-xs text-red-500">{errors.delivered_at.message}</p>
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <Label htmlFor={fieldId('delivery_status')} className="text-xs text-slate-600">
              
              {t('حالة التسليم')}
            </Label>
            <div className="relative min-w-0">
              <select
                id={fieldId('delivery_status')}
                className="input h-9 min-w-0 appearance-none py-0 pe-9 ps-3"
                {...register('delivery_status')}
              >
                {TRANSPORT_POD_DELIVERY_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t(o.label)}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute end-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
            {errors.delivery_status && (
              <p className="text-xs text-red-500">{errors.delivery_status.message}</p>
            )}
          </div>
        </div>

        {(showShortage || showDamaged) && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {showShortage && (
              <div className="space-y-1">
                <Label htmlFor={fieldId('shortage_quantity')} className="text-xs text-slate-600">
                  
                  {t('كمية النقص')}
                </Label>
                <input
                  id={fieldId('shortage_quantity')}
                  type="number"
                  step="0.01"
                  min="0"
                  className="input h-9"
                  {...register('shortage_quantity', nullableNumber)}
                />
                {errors.shortage_quantity && (
                  <p className="text-xs text-red-500">{errors.shortage_quantity.message}</p>
                )}
              </div>
            )}
            {showDamaged && (
              <div className="space-y-1">
                <Label htmlFor={fieldId('damaged_quantity')} className="text-xs text-slate-600">
                  
                  {t('الكمية التالفة')}
                </Label>
                <input
                  id={fieldId('damaged_quantity')}
                  type="number"
                  step="0.01"
                  min="0"
                  className="input h-9"
                  {...register('damaged_quantity', nullableNumber)}
                />
                {errors.damaged_quantity && (
                  <p className="text-xs text-red-500">{errors.damaged_quantity.message}</p>
                )}
              </div>
            )}
            {deliveryStatus === 'partial' && (
              <div className="space-y-1">
                <Label htmlFor={fieldId('delivered_quantity')} className="text-xs text-slate-600">
                  
                  {t('الكمية المسلّمة')}
                </Label>
                <input
                  id={fieldId('delivered_quantity')}
                  type="number"
                  step="0.01"
                  min="0"
                  className="input h-9"
                  {...register('delivered_quantity', nullableNumber)}
                />
              </div>
            )}
          </div>
        )}

        <div className="space-y-1">
          <Label htmlFor={fieldId('notes')} className="text-xs text-slate-600">
            
            {t('ملاحظات التسليم')}
          </Label>
          <textarea
            id={fieldId('notes')}
            className="input min-h-[56px] py-2"
            placeholder={t('اختياري')}
            rows={2}
            {...register('notes')}
          />
          {showNotesHint && (
            <p className="text-[11px] text-slate-500">
              {deliveryStatus === 'rejected'
                ? t('ملاحظات سبب الرفض مطلوبة عند إثبات التسليم.')
                : t('التسليم الجزئي يتطلب كمية نقص أو ملاحظات.')}
            </p>
          )}
          {errors.notes && <p className="text-xs text-red-500">{errors.notes.message}</p>}
        </div>

        {serverError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{serverError}</p>
        )}
      </fieldset>
    )

    return (
      <FormProvider {...methods}>
        <form id={formId} onSubmit={submitHandler} className="contents" noValidate>
          {children ? children(deliveryFields) : deliveryFields}
        </form>
      </FormProvider>
    )
  }
)

TransportPodForm.displayName = 'TransportPodForm'
