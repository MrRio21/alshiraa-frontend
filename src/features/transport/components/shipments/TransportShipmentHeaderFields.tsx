import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormRegisterReturn,
} from 'react-hook-form'
import type { ReactNode } from 'react'
import { ArrowLeft, Lock, MapPin, Navigation } from 'lucide-react'
import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'
import { cn } from '@/lib/utils'
import {
  CARGO_FORM_LABELS,
  CARGO_FORMS,
  OPERATION_TYPE_LABELS,
  OPERATION_TYPES,
  SHIPMENT_MODE_LABELS,
  SHIPMENT_MODES,
} from '@/features/shipments/utils/shipmentLabels'
import {
  CONTAINER_PICKUP_PLACE_TYPES,
  type TransportShipmentHeaderValues,
} from '../../schemas/transportShipment.schema'
import { PICKUP_PLACE_TYPE_LABELS } from '../../constants/transportShipment.constants'
import { ChoiceChips, FieldError, FormStep, MoreDetails, Required } from './shipmentFormParts'

interface Props {
  control: Control<TransportShipmentHeaderValues>
  register: UseFormRegister<TransportShipmentHeaderValues>
  errors: FieldErrors<TransportShipmentHeaderValues>
  /** Called when the client changes — the hidden sub-client must be cleared. */
  onClientChange?: () => void
  /** When given, the operation number is shown as an editable input bound to this field. */
  transactionNumberField?: { registration: UseFormRegisterReturn; error?: string }
  /** Extra fields at the end of step 1 (the create page's container count). */
  operationExtra?: ReactNode
  /**
   * A step rendered right after the pickup / delivery step (the create
   * page's containers). When given it takes number 3 and cargo shifts by one.
   */
  afterRoute?: ReactNode
}

const PRIORITY_CHIPS = [
  { value: 0, label: 'عادي', checked: 'border-navy-800 bg-navy-800 text-white' },
  { value: 1, label: 'مرتفع', checked: 'border-amber-500 bg-amber-500 text-white' },
  { value: 2, label: 'عاجل', checked: 'border-brand-red bg-brand-red text-white' },
] as const

/** The shipment's priority — the transport order opened from it starts with it. */
function PriorityChips({
  value,
  onChange,
  className,
}: {
  value: number
  onChange: (value: number) => void
  className?: string
}) {
  return (
    <fieldset className={cn('space-y-1.5', className)}>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">{t('الأولوية')}</legend>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('الأولوية')}>
        {PRIORITY_CHIPS.map((chip) => {
          const active = value === chip.value
          return (
            <button
              key={chip.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(chip.value)}
              className={cn(
                'inline-flex h-9 items-center rounded-lg border px-3.5 text-sm transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700/30',
                active
                  ? chip.checked
                  : 'border-slate-200 bg-white text-slate-700 hover:border-navy-300 hover:bg-navy-50'
              )}
              data-testid={`shipment-priority-${chip.value}`}
            >
              {t(chip.label)}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function filled(value: unknown): boolean {
  return typeof value === 'string' ? value.trim() !== '' : value !== null && value !== undefined
}

/**
 * The agreed transport request data, as three short numbered steps:
 * the operation, the route, and the cargo. Optional fields that most
 * shipments leave empty sit behind "more details".
 */
export function TransportShipmentHeaderFields({
  control,
  register,
  errors,
  onClientChange,
  transactionNumberField,
  operationExtra,
  afterRoute,
}: Props) {
  const cargoStep = afterRoute ? 4 : 3
  const [portId, pickupType, notes, deliveryNotes] = useWatch({
    control,
    name: ['port_of_entry_id', 'pickup_place_type', 'notes', 'delivery_notes'],
  })
  // A port on the shipment is the pickup of every container.
  const hasPort = typeof portId === 'number' && portId > 0

  return (
    <>
      <FormStep id="step-operation" step={1} title={t('العميل والعملية')}>
        <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-3">
          <div className={transactionNumberField ? 'space-y-1.5 md:col-span-2' : 'space-y-1.5 md:col-span-3'}>
            <Label>
              {t('العميل')}
              <Required />
            </Label>
            <Controller
              name="client_id"
              control={control}
              render={({ field }) => (
                <ResourceOptionSelect
                  resourcePath="clients"
                  value={field.value ?? null}
                  onChange={(id) => {
                    field.onChange(id)
                    onClientChange?.()
                  }}
                  emptyLabel={t('— اختر العميل —')}
                />
              )}
            />
            <FieldError message={errors.client_id?.message} />
          </div>

          {transactionNumberField ? (
            <div className="space-y-1.5">
              <Label>{t('رقم العملية')}</Label>
              <Input
                {...transactionNumberField.registration}
                placeholder="GST0001"
                dir="ltr"
                className="font-mono font-semibold uppercase"
              />
              <FieldError message={transactionNumberField.error} />
            </div>
          ) : null}

          <ChoiceChips
            label={
              <>
                {t('نوع العملية')}
                <Required />
              </>
            }
            options={OPERATION_TYPES}
            labels={OPERATION_TYPE_LABELS}
            registration={register('operation_type')}
            error={errors.operation_type?.message}
          />

          <ChoiceChips
            label={
              <>
                {t('وسيلة الشحن')}
                <Required />
              </>
            }
            options={SHIPMENT_MODES}
            labels={SHIPMENT_MODE_LABELS}
            registration={register('shipment_mode')}
            error={errors.shipment_mode?.message}
            className="md:col-span-2"
          />

          <ChoiceChips
            label={
              <>
                {t('شكل الحمولة')}
                <Required />
              </>
            }
            options={CARGO_FORMS}
            labels={CARGO_FORM_LABELS}
            registration={register('cargo_form')}
            error={errors.cargo_form?.message}
            className="md:col-span-3"
          />

          <Controller
            name="priority"
            control={control}
            render={({ field }) => (
              <PriorityChips value={field.value ?? 0} onChange={field.onChange} className="md:col-span-3" />
            )}
          />

          <div className="space-y-1.5">
            <Label>{t('الميناء')}</Label>
            <Controller
              name="port_of_entry_id"
              control={control}
              render={({ field }) => (
                <ResourceOptionSelect resourcePath="ports" value={field.value ?? null} onChange={field.onChange} />
              )}
            />
            <FieldError message={errors.port_of_entry_id?.message} />
          </div>

          {operationExtra}

          <div className="space-y-1.5">
            <Label>
              {t('رقم البوليصة')}
              <Required />
            </Label>
            <Input {...register('bl_number')} dir="ltr" className="font-mono" />
            <FieldError message={errors.bl_number?.message} />
          </div>

          <div className="space-y-1.5">
            <Label>REF NO.</Label>
            <Input {...register('client_reference_number')} dir="ltr" className="font-mono" />
            <FieldError message={errors.client_reference_number?.message} />
          </div>

          <div className="space-y-1.5">
            <Label>{t('رقم البيان الجمركي')}</Label>
            <Input {...register('bayan_number')} dir="ltr" className="font-mono" />
            <FieldError message={errors.bayan_number?.message} />
          </div>
        </div>

        <MoreDetails label={t('ملاحظات')} defaultOpen={filled(notes)}>
          <textarea {...register('notes')} rows={2} className="input w-full" />
        </MoreDetails>
      </FormStep>

      <FormStep id="step-route" step={2} title={t('الاستلام والتسليم')}>
        <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <MapPin className="h-3.5 w-3.5" />
              {t('من — الاستلام')}
            </p>

            {hasPort ? (
              <div className="space-y-1.5">
                <Label>{t('موقع الاستلام')}</Label>
                <p className="flex h-9 items-center gap-1.5 rounded-lg border border-navy-200 bg-navy-50 px-3 text-sm font-medium text-navy-800">
                  <Lock className="h-3.5 w-3.5" />
                  {t('ميناء الشحنة')}
                </p>
                <p className="text-xs text-slate-500">{t('الميناء هو موقع استلام كل الحاويات')}</p>
              </div>
            ) : (
              <ChoiceChips
                label={
                  <>
                    {t('موقع الاستلام')}
                    <Required />
                  </>
                }
                options={CONTAINER_PICKUP_PLACE_TYPES}
                labels={PICKUP_PLACE_TYPE_LABELS}
                registration={register('pickup_place_type')}
                error={errors.pickup_place_type?.message}
              />
            )}

            {hasPort ? null : pickupType === 'yard' ? (
              <div className="space-y-1.5">
                <Label>
                  {t('الساحة')}
                  <Required />
                </Label>
                <Controller
                  name="pickup_yard_id"
                  control={control}
                  render={({ field }) => (
                    <ResourceOptionSelect resourcePath="yards" value={field.value ?? null} onChange={field.onChange} />
                  )}
                />
                <FieldError message={errors.pickup_yard_id?.message} />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>
                  {t('المدينة')}
                  <Required />
                </Label>
                <Controller
                  name="pickup_city_id"
                  control={control}
                  render={({ field }) => (
                    <ResourceOptionSelect resourcePath="cities" value={field.value ?? null} onChange={field.onChange} />
                  )}
                />
                <FieldError message={errors.pickup_city_id?.message} />
              </div>
            )}

            <div className="space-y-1.5">
              <Label>{t('رابط الموقع')}</Label>
              <Input {...register('pickup_location_url')} dir="ltr" placeholder="https://maps.google.com/..." />
              <FieldError message={errors.pickup_location_url?.message} />
            </div>
          </div>

          <div className="hidden items-center justify-center md:flex" aria-hidden>
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400">
              <ArrowLeft className="h-4 w-4 ltr:rotate-180" />
            </span>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Navigation className="h-3.5 w-3.5" />
              {t('إلى — التسليم')}
            </p>
            <div className="space-y-1.5">
              <Label>
                {t('المدينة')}
                <Required />
              </Label>
              <Controller
                name="delivery_city_id"
                control={control}
                render={({ field }) => (
                  <ResourceOptionSelect resourcePath="cities" value={field.value ?? null} onChange={field.onChange} />
                )}
              />
              <FieldError message={errors.delivery_city_id?.message} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('رابط الموقع')}</Label>
              <Input {...register('location_url')} dir="ltr" placeholder="https://maps.google.com/..." />
              <FieldError message={errors.location_url?.message} />
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label>
              {t('رقم المستلم')}
              <Required />
            </Label>
            <Input {...register('recipient_phone')} dir="ltr" inputMode="tel" />
            <FieldError message={errors.recipient_phone?.message} />
          </div>
          <div className="space-y-1.5">
            <Label>{t('اسم المستلم')}</Label>
            <Input {...register('recipient_name')} />
          </div>
          <div className="space-y-1.5">
            <Label>{t('موعد التسليم المطلوب')}</Label>
            <Input type="datetime-local" {...register('requested_delivery_at')} />
          </div>
        </div>

        <MoreDetails label={t('تعليمات التسليم')} defaultOpen={filled(deliveryNotes)}>
          <textarea {...register('delivery_notes')} rows={2} className="input w-full" />
        </MoreDetails>
      </FormStep>

      {afterRoute}

      <FormStep
        id="step-cargo"
        step={cargoStep}
        title={t('البضاعة')}
        hint={t('تنتقل تلقائيًا إلى أمر النقل')}
      >
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="col-span-2 space-y-1.5">
            <Label>{t('وصف البضاعة')}</Label>
            <Input {...register('cargo_description')} placeholder={t('مثال: سيراميك، حديد، مواد غذائية')} />
            <FieldError message={errors.cargo_description?.message} />
          </div>
          <div className="space-y-1.5">
            <Label>{t('عدد الطرود')}</Label>
            <Input {...register('packages_count')} type="number" min={0} step={1} dir="ltr" inputMode="numeric" />
            <FieldError message={errors.packages_count?.message} />
          </div>
          <div className="space-y-1.5">
            <Label>{t('الوزن (كجم)')}</Label>
            <Input {...register('gross_weight')} type="number" min={0} step="any" dir="ltr" inputMode="decimal" />
            <FieldError message={errors.gross_weight?.message} />
          </div>
        </div>
      </FormStep>
    </>
  )
}
