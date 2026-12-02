import { useEffect, useState } from 'react'
import {
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, Loader2, Paperclip, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { shipmentKeys } from '@/lib/query-keys'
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
  hasPendingFiles,
  uploadPendingAttachments,
  type PendingAttachments,
  type PendingFilesByType,
  type PendingNamedFile,
} from '../../utils/uploadPendingAttachments'
import { documentTypeLabel, useTransportDocumentTypes } from '../../hooks/useTransportDocumentTypes'
import { TransportShipmentHeaderFields } from './TransportShipmentHeaderFields'
import { IntakeContainerSection } from './IntakeContainerSection'
import { FormStep, PendingExtraFiles, PendingFilePicker } from './shipmentFormParts'

/** Upper bound for the "number of containers" field. */
const MAX_CONTAINERS = 100

const EMPTY_CONTAINER: TransportShipmentContainerValues = {
  container_number: '',
  container_size: '',
  container_type: '',
  return_due_date: '',
  own_pickup: false,
  pickup_place_type: '',
  pickup_yard_id: null,
  pickup_city_id: null,
  pickup_location_url: '',
  own_delivery: false,
  delivery_city_id: null,
  location_url: '',
  recipient_name: '',
  recipient_phone: '',
}

function omitKeys<T>(record: Record<string, T>, keys: string[]): Record<string, T> {
  const next = { ...record }
  for (const key of keys) delete next[key]
  return next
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
  // GLS moves containers — the usual form is picked already.
  cargo_form: 'container' as CreateTransportShipmentValues['cargo_form'],
  shipping_line_id: null,
  port_of_entry_id: null,
  priority: 0,
  notes: '',
  cargo_description: '',
  packages_count: '',
  gross_weight: '',
  // Used only without a port — a chosen port is the pickup.
  pickup_place_type: 'city' as CreateTransportShipmentValues['pickup_place_type'],
  pickup_yard_id: null,
  pickup_city_id: null,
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
  const queryClient = useQueryClient()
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

  const { data: documentTypes } = useTransportDocumentTypes()
  const shipmentDocumentTypes = documentTypes?.shipment ?? []
  const containerDocumentTypes = documentTypes?.container ?? []

  // Files picked before saving — uploaded right after the shipment is created.
  const [shipmentFiles, setShipmentFiles] = useState<PendingFilesByType>({})
  const [containerFiles, setContainerFiles] = useState<Record<string, PendingFilesByType>>({})
  const [shipmentExtras, setShipmentExtras] = useState<PendingNamedFile[]>([])
  const [containerExtras, setContainerExtras] = useState<Record<string, PendingNamedFile[]>>({})
  const otherTypeId = documentTypes?.other?.id ?? null
  const [isUploading, setIsUploading] = useState(false)
  // What is typed in "number of containers"; null → show the actual count.
  const [countDraft, setCountDraft] = useState<string | null>(null)

  // A port on the shipment is the pickup of every container.
  const shipmentHasPort = hasId(values.port_of_entry_id)

  /**
   * "Number of containers" → add empty sections or drop the last ones.
   * `focusNew` is off for the count field so typing there does not jump the
   * page down to the new container.
   */
  const setContainerTotal = (raw: number, focusNew = false) => {
    const total = Math.min(MAX_CONTAINERS, Math.max(1, Number.isFinite(raw) ? Math.floor(raw) : 1))
    if (total > fields.length) {
      append(
        Array.from({ length: total - fields.length }, () => ({ ...EMPTY_CONTAINER })),
        { shouldFocus: focusNew }
      )
    } else if (total < fields.length) {
      const dropped = fields.slice(total)
      remove(dropped.map((_, offset) => total + offset))
      const droppedIds = dropped.map((field) => field.id)
      setContainerFiles((current) => omitKeys(current, droppedIds))
      setContainerExtras((current) => omitKeys(current, droppedIds))
    }
  }

  const removeContainer = (index: number) => {
    const id = fields[index]?.id
    remove(index)
    if (id) {
      setContainerFiles((current) => omitKeys(current, [id]))
      setContainerExtras((current) => omitKeys(current, [id]))
    }
  }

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
    {
      label: t('موقع الاستلام ومدينة التسليم'),
      done:
        (shipmentHasPort
          ? true
          : values.pickup_place_type === 'yard'
            ? hasId(values.pickup_yard_id)
            : hasId(values.pickup_city_id)) && hasId(values.delivery_city_id),
      target: 'step-route',
    },
    { label: t('رقم المستلم'), done: hasText(values.recipient_phone), target: 'step-route' },
    ...(isContainerCargo
      ? [{ label: t('حاوية واحدة على الأقل'), done: containerCount > 0, target: 'step-containers' }]
      : []),
  ]
  const doneCount = checklist.filter((item) => item.done).length

  const onSubmit = (formValues: CreateTransportShipmentValues) => {
    const pending: PendingAttachments = {
      shipment: shipmentFiles,
      shipmentExtras,
      otherTypeId,
      containers: fields.map((field, index) => ({
        containerNumber: formValues.containers[index]?.container_number ?? '',
        files: containerFiles[field.id] ?? {},
        extras: containerExtras[field.id] ?? [],
      })),
    }

    createShipment(toCreatePayload(formValues), {
      onSuccess: async (item) => {
        if (hasPendingFiles(pending)) {
          setIsUploading(true)
          const outcome = await uploadPendingAttachments(item, pending)
          setIsUploading(false)
          void queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(item.shipment_id) })
          if (outcome.failed.length > 0) {
            toast.error(`${t('تعذر رفع بعض المرفقات — ارفعها من صفحة الشحنة')}: ${outcome.failed.join('، ')}`)
          }
        }
        navigate(`/transport/shipments/${item.shipment_id}/edit?created=1`)
      },
      onError: (error) => {
        const validationErrors = getValidationErrors(error)
        if (validationErrors && !applyServerValidationErrors(validationErrors, setError)) {
          toast.error(getErrorMessage(error, t('تعذر تسجيل شحنة النقل')))
        }
      },
    })
  }

  const submitButton = (className?: string) => (
    <Button type="submit" disabled={isPending || isUploading} className={cn('min-w-[150px]', className)}>
      {(isPending || isUploading) && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
      {isUploading ? t('جارٍ رفع المرفقات...') : t('تسجيل الشحنة')}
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
            operationExtra={isContainerCargo ? (
              <div className="space-y-1.5">
                <Label htmlFor="containers_total">
                  {t('عدد الحاويات')}
                  <span className="text-red-500"> *</span>
                </Label>
                <Input
                  id="containers_total"
                  type="text"
                  dir="ltr"
                  inputMode="numeric"
                  autoComplete="off"
                  className="font-semibold"
                  value={countDraft ?? String(fields.length)}
                  onChange={(event) => {
                    // Free typing: keep what was typed (even empty) and apply
                    // it once it is a whole number of at least 1.
                    const typed = event.target.value.replace(/[^\d]/g, '')
                    setCountDraft(typed)
                    if (typed !== '' && Number(typed) >= 1) setContainerTotal(Number(typed))
                  }}
                  onBlur={() => setCountDraft(null)}
                />
              </div>
            ) : null}
            afterRoute={isContainerCargo ? (
            <FormStep
              id="step-containers"
              step={3}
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
              <p className="mb-3 text-xs text-slate-500">
                {t('كل حاوية تأخذ موقع الاستلام والتسليم والمستلم من الشحنة، ويمكن تغييرها لحاوية بعينها.')}
              </p>

              <div className="space-y-5">
                {fields.map((field, index) => (
                  <IntakeContainerSection
                    key={field.id}
                    index={index}
                    control={control}
                    register={register}
                    errors={errors}
                    shipmentHasPort={shipmentHasPort}
                    canRemove={fields.length > 1}
                    onRemove={() => removeContainer(index)}
                    documentTypes={containerDocumentTypes}
                    files={containerFiles[field.id] ?? {}}
                    onFilesChange={(typeId, next) =>
                      setContainerFiles((current) => ({
                        ...current,
                        [field.id]: { ...(current[field.id] ?? {}), [typeId]: next },
                      }))
                    }
                    canAddExtras={otherTypeId !== null}
                    extras={containerExtras[field.id] ?? []}
                    onExtrasChange={(next) => setContainerExtras((current) => ({ ...current, [field.id]: next }))}
                    setOwnPickup={(on) => {
                      setValue(`containers.${index}.own_pickup`, on)
                      if (on && !values.containers?.[index]?.pickup_place_type) {
                        setValue(`containers.${index}.pickup_place_type`, 'city')
                      }
                    }}
                    setOwnDelivery={(on) => setValue(`containers.${index}.own_delivery`, on)}
                  />
                ))}
              </div>

              {errors.containers?.message || errors.containers?.root?.message ? (
                <p className="mt-2 text-sm text-red-500">
                  {t(errors.containers?.message ?? errors.containers?.root?.message ?? '')}
                </p>
              ) : null}

              <button
                type="button"
                onClick={() => setContainerTotal(fields.length + 1, true)}
                disabled={fields.length >= MAX_CONTAINERS}
                className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 text-sm font-medium text-navy-700 transition-colors hover:border-navy-400 hover:bg-navy-50 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {t('إضافة حاوية')}
              </button>
            </FormStep>
            ) : null}
          />

          <FormStep
            id="step-attachments"
            step={isContainerCargo ? 5 : 4}
            title={t('مرفقات الشحنة')}
            hint={t('اختيارية — تُرفع مع الحفظ')}
          >
            {shipmentDocumentTypes.length === 0 ? (
              <p className="text-sm text-slate-400">{t('لا توجد أنواع مرفقات معرّفة')}</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {shipmentDocumentTypes.map((type) => (
                  <div key={type.id} className="space-y-1.5 rounded-lg border border-slate-200 p-3">
                    <p className="text-sm font-semibold text-slate-700">{documentTypeLabel(type)}</p>
                    <PendingFilePicker
                      label={t('اختيار ملف')}
                      files={shipmentFiles[type.id] ?? []}
                      onChange={(next) => setShipmentFiles((current) => ({ ...current, [type.id]: next }))}
                    />
                  </div>
                ))}
              </div>
            )}
            {otherTypeId !== null ? (
              <div className="mt-3 rounded-lg border border-dashed border-slate-300 p-3">
                <p className="mb-2 text-sm font-semibold text-slate-700">{t('ملفات إضافية')}</p>
                <PendingExtraFiles files={shipmentExtras} onChange={setShipmentExtras} />
              </div>
            ) : null}
          </FormStep>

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
                {t('المرفقات المختارة تُرفع تلقائيًا بعد الحفظ.')}
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}
