import { useRef, useState, type ReactNode } from 'react'
import { Controller, useWatch, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue } from 'react-hook-form'
import { MapPin, Navigation } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { resolvePickupCityFromLocation } from '../../hooks/useCreateTransportOrderDefaults'
import { TransportLocationSelect } from '../shared/TransportLocationSelect'
import type { TransportOrderPlanningFormInput } from '../../schemas/transportOrder.schema'
import type { PlanningSourceKind } from '../../utils/transportOrderPlanningForm.helpers'
import { t } from '@/i18n/t'

const CITY_SELECT_CLASS = 'input h-9 w-full py-1.5'

export type PlanningFieldSources = {
  pickupCity?: PlanningSourceKind
  pickupLocation?: PlanningSourceKind
  pickupMaps?: PlanningSourceKind
  deliveryCity?: PlanningSourceKind
  deliveryLocation?: PlanningSourceKind
  deliveryMaps?: PlanningSourceKind
  receiverName?: PlanningSourceKind
  receiverPhone?: PlanningSourceKind
}

export type CitySelectFallback = { id: number; name: string } | null
export type LocationSelectFallback = { id: number; name: string } | null

interface TransportOrderDefaultPlanningFieldsProps {
  control: Control<TransportOrderPlanningFormInput>
  register: UseFormRegister<TransportOrderPlanningFormInput>
  setValue: UseFormSetValue<TransportOrderPlanningFormInput>
  errors: FieldErrors<TransportOrderPlanningFormInput>
  disabled?: boolean
  cities?: Array<{
    id: number
    name?: string | null
    name_ar?: string | null
    name_en?: string | null
  }>
  pickupCityFallback?: CitySelectFallback
  pickupLocationFallback?: LocationSelectFallback
  deliveryCityFallback?: CitySelectFallback
  deliveryLocationFallback?: LocationSelectFallback
  sources?: PlanningFieldSources
  helperText?: string
  title?: string
  pickupTitle?: string
  deliveryTitle?: string
  receiverTitle?: string
  autoFillPickupCityFromLocation?: boolean
  arrivalPortName?: string | null
  pickupDefaultLocationType?: number | ''
}

export function TransportOrderDefaultPlanningFields({
  control,
  register,
  setValue,
  errors,
  disabled,
  cities = [],
  pickupCityFallback,
  pickupLocationFallback,
  deliveryCityFallback,
  deliveryLocationFallback,
  sources,
  helperText = t('سيتم تطبيق هذه البيانات مبدئيًا على الحاويات، ويمكن تعديل وجهة كل حاوية بشكل مستقل قبل تشغيلها.'),
  title = t('بيانات النقل الافتراضية'),
  pickupTitle = t('الاستلام الافتراضي'),
  deliveryTitle = t('التسليم الافتراضي'),
  receiverTitle = t('جهة الاتصال عند التسليم'),
  autoFillPickupCityFromLocation = false,
  arrivalPortName,
  pickupDefaultLocationType = '',
}: TransportOrderDefaultPlanningFieldsProps) {
  const pickupCityManualRef = useRef(false)
  const [showPickupMaps, setShowPickupMaps] = useState(false)
  const [showDeliveryMaps, setShowDeliveryMaps] = useState(false)
  const pickupMapsUrl = useWatch({ control, name: 'pickup_location_url' }) ?? ''
  const deliveryMapsUrl = useWatch({ control, name: 'location_url' }) ?? ''
  const deliveryCityId = useWatch({ control, name: 'delivery_city_id' })
  const pickupMapsVisible =
    showPickupMaps || Boolean(pickupMapsUrl?.trim()) || Boolean(errors.pickup_location_url)
  const deliveryMapsVisible =
    showDeliveryMaps || Boolean(deliveryMapsUrl?.trim()) || Boolean(errors.location_url)

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <div className="border-b border-slate-100 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-slate-900">{t(title)}</h2>
        {helperText ? <p className="mt-0.5 max-w-3xl text-[11px] leading-4 text-slate-500">{t(helperText)}</p> : null}
      </div>

      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2">
        <PlanningColumn
          icon={<Navigation className="h-3.5 w-3.5" />}
          title={t(pickupTitle)}
        >
          {arrivalPortName ? (
            <p className="text-[11px] leading-4 text-navy-800">
              <span className="font-medium">{t('منفذ الوصول')}:</span> {arrivalPortName}
            </p>
          ) : null}
          <Field
            label={t('مدينة الاستلام')}
            required
            source={sources?.pickupCity}
            error={errors.pickup_city_id?.message}
          >
            <Controller
              name="pickup_city_id"
              control={control}
              render={({ field }) => (
                <CitySelect
                  value={field.value || null}
                  onChange={(id) => {
                    pickupCityManualRef.current = true
                    field.onChange(id ?? 0)
                  }}
                  allowEmpty
                  emptyLabel={t('اختر المدينة')}
                  className={cn(CITY_SELECT_CLASS, errors.pickup_city_id && 'input-error')}
                  selectedFallback={pickupCityFallback}
                  disabled={disabled}
                />
              )}
            />
          </Field>
          <LocationGroup
            source={sources?.pickupLocation ?? sources?.pickupMaps}
            mapsVisible={pickupMapsVisible}
            mapsError={errors.pickup_location_url?.message}
            onShowMaps={() => setShowPickupMaps(true)}
            mapsAriaLabel={t('رابط خرائط جوجل للاستلام')}
            select={
              <Controller
                name="pickup_location_id"
                control={control}
                render={({ field }) => (
                  <TransportLocationSelect
                    value={field.value}
                    onChange={(id, location) => {
                      field.onChange(id)
                      if (!autoFillPickupCityFromLocation || pickupCityManualRef.current) return
                      const resolved = resolvePickupCityFromLocation(location, cities)
                      if (resolved.id > 0) {
                        setValue('pickup_city_id', resolved.id, { shouldValidate: true })
                      }
                    }}
                    disabled={disabled}
                    placeholder={t('اختر ميناء أو ساحة مسجّلة...')}
                    selectedFallback={pickupLocationFallback}
                    defaultLocationType={pickupDefaultLocationType}
                  />
                )}
              />
            }
            mapsInput={
              <input
                className={cn('input h-9 py-1.5', errors.pickup_location_url && 'input-error')}
                dir="ltr"
                placeholder="https://maps.google.com/..."
                disabled={disabled}
                aria-label={t('رابط خرائط جوجل للاستلام')}
                {...register('pickup_location_url')}
              />
            }
          />
        </PlanningColumn>

        <PlanningColumn
          icon={<MapPin className="h-3.5 w-3.5" />}
          title={t(deliveryTitle)}
        >
          <Field
            label={t('مدينة التسليم')}
            required
            source={sources?.deliveryCity}
            error={errors.delivery_city_id?.message}
          >
            <Controller
              name="delivery_city_id"
              control={control}
              render={({ field }) => (
                <CitySelect
                  value={field.value || null}
                  onChange={(id) => {
                    // A saved location belongs to one city — drop it when the city changes.
                    if ((id ?? 0) !== (field.value ?? 0)) {
                      setValue('delivery_location_id', null, { shouldDirty: true })
                    }
                    field.onChange(id ?? 0)
                  }}
                  allowEmpty
                  emptyLabel={t('اختر المدينة')}
                  className={cn(CITY_SELECT_CLASS, errors.delivery_city_id && 'input-error')}
                  selectedFallback={deliveryCityFallback}
                  disabled={disabled}
                />
              )}
            />
          </Field>
          <LocationGroup
            source={sources?.deliveryLocation ?? sources?.deliveryMaps}
            mapsVisible={deliveryMapsVisible}
            mapsError={errors.location_url?.message}
            onShowMaps={() => setShowDeliveryMaps(true)}
            mapsAriaLabel={t('رابط خرائط جوجل للتسليم')}
            select={
              (deliveryCityId ?? 0) > 0 ? (
                <Controller
                  name="delivery_location_id"
                  control={control}
                  render={({ field }) => (
                    <TransportLocationSelect
                      value={field.value}
                      onChange={field.onChange}
                      disabled={disabled}
                      cityId={deliveryCityId}
                      placeholder={t('اختر موقع عميل أو مستودع مسجّل...')}
                      selectedFallback={deliveryLocationFallback}
                    />
                  )}
                />
              ) : (
                <p className="text-xs text-slate-400">{t('اختر مدينة التسليم أولاً لعرض المواقع المحفوظة.')}</p>
              )
            }
            mapsInput={
              <input
                className={cn(
                  'input h-9 py-1.5 text-slate-800',
                  errors.location_url && 'input-error'
                )}
                dir="ltr"
                placeholder="https://maps.google.com/..."
                disabled={disabled}
                aria-label={t('رابط خرائط جوجل للتسليم')}
                {...register('location_url')}
              />
            }
          />
        </PlanningColumn>
      </div>

      <div className="border-t border-slate-100 px-4 py-2.5">
        <h3 className="text-xs font-semibold text-slate-600">{t(receiverTitle)}</h3>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Field
            label={t('اسم المستلم')}
            optional
            source={sources?.receiverName}
            error={errors.receiver_name?.message}
          >
            <input
              className={cn('input h-9 py-1.5', errors.receiver_name && 'input-error')}
              disabled={disabled}
              {...register('receiver_name')}
            />
          </Field>
          <Field
            label={t('هاتف المستلم')}
            optional
            source={sources?.receiverPhone}
            error={errors.receiver_phone?.message}
          >
            <input
              className={cn('input h-9 py-1.5', errors.receiver_phone && 'input-error')}
              dir="ltr"
              disabled={disabled}
              {...register('receiver_phone')}
            />
          </Field>
        </div>
      </div>
    </section>
  )
}

function PlanningColumn({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-navy-700 shadow-sm">
          {icon}
        </span>
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      </div>
      {children}
    </div>
  )
}

function LocationGroup({
  source,
  select,
  mapsVisible,
  mapsInput,
  mapsError,
  mapsAriaLabel,
  onShowMaps,
}: {
  source?: PlanningSourceKind
  select: ReactNode
  mapsVisible: boolean
  mapsInput: ReactNode
  mapsError?: string
  mapsAriaLabel: string
  onShowMaps: () => void
}) {
  return (
    <div className="space-y-1.5 rounded-lg border border-dashed border-slate-200 bg-white px-2.5 py-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-700">{t('تفاصيل الموقع')}</p>
        <SourceHint kind={source} />
      </div>
      <p className="text-[11px] leading-4 text-slate-500">
        {t('اختياري: موقع محفوظ أو رابط خرائط.')}
      </p>
      <div>{select}</div>
      {mapsVisible ? (
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">{t('رابط خرائط جوجل')}</p>
          <div aria-label={mapsAriaLabel}>{mapsInput}</div>
          {mapsError ? <p className="text-xs text-red-600">{mapsError}</p> : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={onShowMaps}
          className="text-xs font-medium text-navy-700 hover:underline"
        >
          {t('+ رابط خرائط جوجل')}
        </button>
      )}
    </div>
  )
}

function Field({
  label,
  required,
  optional,
  source,
  error,
  hint,
  className,
  children,
}: {
  label: string
  required?: boolean
  optional?: boolean
  source?: PlanningSourceKind
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-center justify-between gap-2">
        <label
          className={cn(
            'inline-flex items-center gap-1.5 text-sm',
            required ? 'font-semibold text-slate-800' : 'text-slate-600'
          )}
        >
          <span>
            {label}
            {required ? <span className="ms-1 text-navy-700">*</span> : null}
          </span>
          {optional ? (
            <span className="text-[11px] font-normal text-slate-400">{t('اختياري')}</span>
          ) : null}
        </label>
        <SourceHint kind={source} />
      </div>
      {hint ? <p className="text-[11px] leading-4 text-slate-400">{hint}</p> : null}
      {children}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  )
}

function SourceHint({ kind }: { kind?: PlanningSourceKind }) {
  if (!kind) return null
  const label =
    kind === 'shipment'
      ? t('من الشحنة')
      : kind === 'port'
        ? t('من منفذ الوصول')
        : kind === 'location'
          ? t('من الموقع')
          : t('معدّل للأمر')
  return (
    <span
      className={cn('shrink-0 text-[11px]', kind === 'edited' ? 'text-amber-700' : 'text-slate-400')}
    >
      {label}
    </span>
  )
}

export function PlanningRouteLabel({ value }: { value: string }) {
  const parts = value.split(' → ')
  if (parts.length !== 2) return <span>{value}</span>
  return (
    <span className="inline-flex items-center gap-1.5">
      <span>{parts[0]}</span>
      <span aria-hidden className="text-slate-400 rtl:-scale-x-100">
        →
      </span>
      <span>{parts[1]}</span>
    </span>
  )
}
