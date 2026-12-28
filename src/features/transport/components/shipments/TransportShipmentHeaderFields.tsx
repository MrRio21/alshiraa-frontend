import {
  Controller,
  useController,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormRegisterReturn,
} from 'react-hook-form'
import { useEffect, type ReactNode } from 'react'
import { ArrowLeft, Lock, MapPin, Navigation } from 'lucide-react'
import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { useResourceOptions } from '@/lib/resourceOptions'
import { SubClientSelect } from '@/features/client-branches/components/SubClientSelect'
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
} from '@/features/transport/utils/shipmentLabels'
import type { TransportShipmentHeaderValues } from '../../schemas/transportShipment.schema'
import { PlaceSelect } from '@/features/places/components/PlaceSelect'
import { placeOfPort, usePlaceOptions } from '@/features/places/hooks/usePlaceOptions'
import { ChoiceChips, FieldError, FormStep, MoreDetails, Required } from './shipmentFormParts'

interface Props {
  control: Control<TransportShipmentHeaderValues>
  register: UseFormRegister<TransportShipmentHeaderValues>
  errors: FieldErrors<TransportShipmentHeaderValues>
  /** Called with the port's place when the port changes — the pickup starts as the port. */
  onPortPlace?: (placeId: number | null) => void
  /** Called when the client changes — the importer (sub-client) belongs to it, so it must be cleared. */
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
  onPortPlace,
  transactionNumberField,
  operationExtra,
  afterRoute,
}: Props) {
  const cargoStep = afterRoute ? 4 : 3
  const [portId, notes, deliveryNotes, clientId] = useWatch({
    control,
    name: ['port_of_entry_id', 'notes', 'delivery_notes', 'client_id'],
  })
  const { data: places } = usePlaceOptions()
  const portPlaceId = placeOfPort(places, portId)

  // With a port chosen the pickup is the port and cannot be changed. Synced
  // here (not only on port change) so it also holds once places finish loading.
  const { field: pickupField } = useController({ control, name: 'pickup_place_id' })
  useEffect(() => {
    if (portPlaceId !== null && pickupField.value !== portPlaceId) pickupField.onChange(portPlaceId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portPlaceId])

  // The contract is not shown: a client with exactly one active contract gets
  // it set in the background (otherwise the server picks the single active one).
  const { data: contracts } = useResourceOptions('transport/shipments/contracts', { client_id: clientId ?? undefined }, {
    enabled: !!clientId,
    skipGlobalErrorHandler: true,
  })
  const { field: contractField } = useController({ control, name: 'client_contract_id' })
  useEffect(() => {
    if (clientId && contractField.value == null && contracts?.length === 1) contractField.onChange(contracts[0].id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, contracts])

  return (
    <>
      <FormStep id="step-operation" step={1} title={t('العميل والعملية')}>
        <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-3">
          <div className={transactionNumberField ? 'space-y-1.5' : 'space-y-1.5 md:col-span-2'}>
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
                  params={{ activity: 'transport' }}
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

          {/* The importer is the API's sub-client: it always belongs to the chosen client. */}
          <div className="space-y-1.5">
            <Label>{t('المستورد')}</Label>
            <Controller
              name="sub_client_id"
              control={control}
              render={({ field }) => (
                <SubClientSelect
                  clientId={typeof clientId === 'number' ? clientId : null}
                  value={field.value ?? null}
                  onChange={field.onChange}
                />
              )}
            />
            <FieldError message={errors.sub_client_id?.message} />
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
                <ResourceOptionSelect
                  resourcePath="ports"
                  value={field.value ?? null}
                  onChange={(id) => {
                    field.onChange(id)
                    onPortPlace?.(placeOfPort(places, id))
                  }}
                />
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

            <div className="space-y-1.5">
              <Label>
                {t('مكان الاستلام')}
                <Required />
              </Label>
              <PlaceSelect
                value={pickupField.value ?? null}
                onChange={pickupField.onChange}
                disabled={portPlaceId !== null}
              />
              {portPlaceId !== null ? (
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Lock className="h-3.5 w-3.5" />
                  {t('مكان الاستلام هو ميناء الشحنة')}
                </p>
              ) : null}
              <FieldError message={errors.pickup_place_id?.message} />
            </div>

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
                {t('مكان التسليم')}
                <Required />
              </Label>
              <Controller
                name="delivery_place_id"
                control={control}
                render={({ field }) => <PlaceSelect value={field.value ?? null} onChange={field.onChange} />}
              />
              <FieldError message={errors.delivery_place_id?.message} />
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
