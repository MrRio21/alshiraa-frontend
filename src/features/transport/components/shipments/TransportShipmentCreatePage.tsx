import { useEffect } from 'react'
import {
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, Loader2, Paperclip, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { useCreateTransportShipment, useNextTransportShipmentNumber } from '../../hooks/useTransportShipments'
import {
  createTransportShipmentSchema,
  type CreateTransportShipmentValues,
  type TransportShipmentContainerValues,
  type TransportShipmentHeaderValues,
} from '../../schemas/transportShipment.schema'
import { toCreatePayload } from '../../utils/transportShipmentForm.helpers'
import {
  CONTAINER_SIZE_LABELS,
  CONTAINER_SIZES,
  CONTAINER_TYPE_LABELS,
  CONTAINER_TYPES,
} from '../../constants/transportShipment.constants'
import { TransportShipmentHeaderFields } from './TransportShipmentHeaderFields'
import { FormStep } from './shipmentFormParts'

const EMPTY_CONTAINER: TransportShipmentContainerValues = {
  container_number: '',
  container_size: '',
  container_type: '',
  return_due_date: '',
}

const DEFAULTS = {
  client_id: undefined as unknown as number,
  sub_client_id: null,
  client_reference_number: '',
  bayan_number: '',
  bl_number: '',
  operation_type: 'import' as CreateTransportShipmentValues['operation_type'],
  // Blank until the user picks one — the schema requires both.
  shipment_mode: '' as unknown as CreateTransportShipmentValues['shipment_mode'],
  cargo_form: '' as unknown as CreateTransportShipmentValues['cargo_form'],
  shipping_line_id: null,
  port_of_entry_id: null,
  notes: '',
  cargo_description: '',
  packages_count: '',
  gross_weight: '',
  pickup_city_id: undefined as unknown as number,
  pickup_location_url: '',
  delivery_city_id: undefined as unknown as number,
  location_url: '',
  recipient_name: '',
  recipient_phone: '',
  requested_delivery_at: '',
  delivery_notes: '',
  return_due_date: '',
  containers: [EMPTY_CONTAINER],
} satisfies CreateTransportShipmentValues

const hasText = (value: unknown) => typeof value === 'string' && value.trim() !== ''
const hasId = (value: unknown) => typeof value === 'number' && value > 0

interface ChecklistItem {
  label: string
  done: boolean
  target: string
}

function scrollToStep(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function TransportShipmentCreatePage() {
  const navigate = useNavigate()
  const { mutate: createShipment, isPending } = useCreateTransportShipment()
  const { data: nextNumber, isLoading: isNumberLoading } = useNextTransportShipmentNumber()

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<CreateTransportShipmentValues>({
    resolver: zodResolver(createTransportShipmentSchema),
    defaultValues: DEFAULTS,
  })

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'containers' })
  const values = useWatch({ control })

  // Containers belong to container cargo only. Clear them for any other cargo
  // form (so hidden rows don't block validation) and restore one empty row
  // when switching back.
  const cargoForm = values.cargo_form
  const isContainerCargo = cargoForm === 'container' || !cargoForm
  useEffect(() => {
    if (!isContainerCargo) {
      replace([])
      setValue('return_due_date', '')
    } else if (fields.length === 0) {
      append({ ...EMPTY_CONTAINER })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isContainerCargo])

  const containerCount = (values.containers ?? []).filter((c) => hasText(c?.container_number)).length

  const checklist: ChecklistItem[] = [
    { label: t('العميل'), done: hasId(values.client_id), target: 'step-operation' },
    {
      label: t('وسيلة الشحن وشكل الحمولة'),
      done: hasText(values.shipment_mode) && hasText(values.cargo_form),
      target: 'step-operation',
    },
    { label: t('رقم البوليصة'), done: hasText(values.bl_number), target: 'step-operation' },
    ...(isContainerCargo
      ? [{ label: t('حاوية واحدة على الأقل'), done: containerCount > 0, target: 'step-containers' }]
      : []),
    {
      label: t('مدينتا الاستلام والتسليم'),
      done: hasId(values.pickup_city_id) && hasId(values.delivery_city_id),
      target: 'step-route',
    },
    { label: t('رقم المستلم'), done: hasText(values.recipient_phone), target: 'step-route' },
  ]
  const doneCount = checklist.filter((item) => item.done).length

  const onSubmit = (formValues: CreateTransportShipmentValues) => {
    createShipment(toCreatePayload(formValues), {
      onSuccess: (item) => navigate(`/transport/shipments/${item.shipment_id}/edit?created=1`),
      onError: (error) => {
        const validationErrors = getValidationErrors(error)
        if (validationErrors && !applyServerValidationErrors(validationErrors, setError)) {
          toast.error(getErrorMessage(error, t('تعذر تسجيل شحنة النقل')))
        }
      },
    })
  }

  const submitButton = (className?: string) => (
    <Button type="submit" disabled={isPending} className={cn('min-w-[150px]', className)}>
      {isPending && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
      {t('تسجيل الشحنة')}
    </Button>
  )

  return (
    <div className="mx-auto max-w-6xl animate-slide-up">
      <div className="mb-5">
        <div className="mb-1.5 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/transport/work-queue" className="transition-colors hover:text-navy-700">
            {t('شحنات النقل')}
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>{t('شحنة جديدة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">{t('تسجيل شحنة نقل جديدة')}</h1>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit, () => toast.error(t('تعذر الحفظ — تحقق من الحقول المطلوبة')))}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]"
      >
        <div className="space-y-4">
          <TransportShipmentHeaderFields
            control={control as unknown as Control<TransportShipmentHeaderValues>}
            register={register as unknown as UseFormRegister<TransportShipmentHeaderValues>}
            errors={errors as FieldErrors<TransportShipmentHeaderValues>}
            onClientChange={() => setValue('sub_client_id', null)}
            afterOperation={isContainerCargo ? (
            <FormStep
              id="step-containers"
              step={2}
              title={t('الحاويات')}
              hint={containerCount > 0 ? `${containerCount}` : undefined}
              aside={
                <div className="flex items-center gap-2">
                  <Label htmlFor="return_due_date" className="whitespace-nowrap text-xs text-slate-500">
                    {t('موعد الرجوع لكل الحاويات')}
                  </Label>
                  <Input id="return_due_date" type="date" className="h-9 w-40" {...register('return_due_date')} />
                </div>
              }
            >
              <div className="hidden grid-cols-[1.5rem_2fr_1fr_1.2fr_1.3fr_2.25rem] gap-2 px-1 pb-1.5 text-xs font-medium text-slate-500 md:grid">
                <span>#</span>
                <span>
                  {t('رقم الحاوية')}
                  <span className="text-red-500"> *</span>
                </span>
                <span>{t('الحجم')}</span>
                <span>{t('النوع')}</span>
                <span>{t('موعد رجوع مختلف')}</span>
                <span />
              </div>

              <div className="space-y-2">
                {fields.map((field, index) => {
                  const rowError = errors.containers?.[index]?.container_number?.message
                  return (
                    <div key={field.id}>
                      <div className="grid grid-cols-2 items-center gap-2 rounded-lg border border-slate-200 p-2 md:grid-cols-[1.5rem_2fr_1fr_1.2fr_1.3fr_2.25rem] md:border-0 md:p-0">
                        <span className="hidden text-center font-mono text-xs text-slate-400 md:block">
                          {index + 1}
                        </span>
                        <Input
                          {...register(`containers.${index}.container_number`)}
                          dir="ltr"
                          className={cn('col-span-2 h-9 font-mono uppercase md:col-span-1', rowError && 'border-red-400')}
                          placeholder="MSKU1234567"
                          aria-label={t('رقم الحاوية')}
                        />
                        <select
                          {...register(`containers.${index}.container_size`)}
                          className="input h-9 w-full"
                          dir="ltr"
                          aria-label={t('الحجم')}
                        >
                          <option value="">{t('الحجم')}</option>
                          {CONTAINER_SIZES.map((size) => (
                            <option key={size} value={size}>
                              {CONTAINER_SIZE_LABELS[size]}
                            </option>
                          ))}
                        </select>
                        <select
                          {...register(`containers.${index}.container_type`)}
                          className="input h-9 w-full"
                          aria-label={t('النوع')}
                        >
                          <option value="">{t('النوع')}</option>
                          {CONTAINER_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {t(CONTAINER_TYPE_LABELS[type])}
                            </option>
                          ))}
                        </select>
                        <Input
                          type="date"
                          className="h-9"
                          {...register(`containers.${index}.return_due_date`)}
                          aria-label={t('موعد رجوع مختلف')}
                        />
                        <button
                          type="button"
                          className="inline-flex h-9 w-9 items-center justify-center justify-self-end rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                          onClick={() => remove(index)}
                          disabled={fields.length === 1}
                          aria-label={t('حذف الحاوية')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {rowError ? <p className="mt-1 ps-8 text-xs text-red-500">{t(rowError)}</p> : null}
                    </div>
                  )
                })}
              </div>

              {errors.containers?.message || errors.containers?.root?.message ? (
                <p className="mt-2 text-sm text-red-500">
                  {t(errors.containers?.message ?? errors.containers?.root?.message ?? '')}
                </p>
              ) : null}

              <button
                type="button"
                onClick={() => append({ ...EMPTY_CONTAINER })}
                className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 text-sm font-medium text-navy-700 transition-colors hover:border-navy-400 hover:bg-navy-50"
              >
                <Plus className="h-4 w-4" />
                {t('إضافة حاوية')}
              </button>
            </FormStep>
            ) : null}
          />

          {/* Phones / tablets: keep the save action reachable without scrolling back. */}
          <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
            <span className="font-mono text-sm font-semibold text-navy-800" dir="ltr">
              {nextNumber ?? '—'}
            </span>
            {submitButton()}
          </div>
        </div>

        <aside className="hidden lg:sticky lg:top-4 lg:block">
          <div className="card overflow-hidden">
            <div className="bg-navy-gradient px-5 py-4 text-white">
              <p className="text-xs text-white/70">{t('رقم العملية')}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-wide" dir="ltr">
                {isNumberLoading ? '…' : (nextNumber ?? '—')}
              </p>
              <p className="mt-1 text-xs text-white/60">{t('يُثبَّت الرقم عند الحفظ')}</p>
            </div>

            <div className="px-5 py-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">{t('الحقول المطلوبة')}</span>
                <span className="font-mono text-slate-500" dir="ltr">
                  {doneCount}/{checklist.length}
                </span>
              </div>
              <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-brand-green transition-all"
                  style={{ width: `${(doneCount / checklist.length) * 100}%` }}
                />
              </div>
              <ul className="space-y-1">
                {checklist.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => scrollToStep(item.target)}
                      className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-start text-sm hover:bg-slate-50"
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                          item.done ? 'border-brand-green bg-brand-green text-white' : 'border-slate-300'
                        )}
                      >
                        {item.done ? <Check className="h-3 w-3" /> : null}
                      </span>
                      <span className={item.done ? 'text-slate-500' : 'text-slate-700'}>{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 border-t border-slate-100 px-5 py-4">
              {submitButton('w-full')}
              <Link to="/transport/work-queue" className="block">
                <Button type="button" variant="outline" className="w-full">
                  {t('إلغاء')}
                </Button>
              </Link>
              <p className="flex items-start gap-1.5 pt-1 text-xs text-slate-500">
                <Paperclip className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {t('ترفع المرفقات بعد الحفظ.')}
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}
