import { useEffect, useState, type ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Check,
  Circle,
  Loader2,
  MapPin,
  Navigation,
  Truck,
  UserRound,
} from 'lucide-react'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import {
  useActiveTransportOrderForShipment,
  useCreateTransportOrderFromShipment,
} from '../../hooks/useTransportOrders'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import { placeLabel, useOrderPlaceOptions, type OrderPlaceValue } from '../../hooks/useOrderPlaceOptions'
import {
  createTransportOrderFromShipmentFormToPayload,
  createTransportOrderFromShipmentSchema,
  EMPTY_CREATE_TRANSPORT_ORDER_FORM,
  type CreateTransportOrderFromShipmentFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportOrderDailyPath } from '../../utils/containerWorkspace.helpers'
import { toDateTimeLocal } from '../../utils/transportShipmentForm.helpers'
import {
  TRANSPORT_EXECUTION_TYPE_OPTIONS,
  TRANSPORT_ORDER_PERMISSIONS,
  TRANSPORT_ORDER_PRIORITY_OPTIONS,
} from '../../constants/transportOrder.constants'
import { CarrierSelect } from '../shared/CarrierSelect'
import { CreateOrderPageHeader, CreateOrderTypeBadges } from './CreateOrderPageHeader'
import { getCreateOrderShipmentIdentity, type CreateOrderShipmentIdentity } from './createOrderShipmentIdentity'
import { OrderPlaceSelect } from './OrderPlaceSelect'

type FormValues = CreateTransportOrderFromShipmentFormInput
type PlaceSource = 'port' | 'shipment' | 'edited' | null

export function CreateTransportOrderFromShipmentPage() {
  const { shipmentId: shipmentIdParam } = useParams()
  const shipmentId = shipmentIdParam ? Number.parseInt(shipmentIdParam, 10) : 0
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canListOrders = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const canListCarriers = hasPermission('transport-carriers.index')
  const [submitError, setSubmitError] = useState<string | null>(null)

  const { data: item, isLoading: isItemLoading, isError, error } = useTransportWorkQueueItem(shipmentId)
  const places = useOrderPlaceOptions(shipmentId > 0)
  const {
    activeOrder,
    isLoading: isOrderLookupLoading,
    refetch: refetchActiveOrder,
  } = useActiveTransportOrderForShipment(shipmentId, canListOrders && shipmentId > 0)
  const { mutate: createOrder, isPending } = useCreateTransportOrderFromShipment()
  const seaContainer = isSeaContainerCargo(null, null, item)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createTransportOrderFromShipmentSchema),
    defaultValues: EMPTY_CREATE_TRANSPORT_ORDER_FORM,
  })

  // Defaults: the shipment's registered port is the pickup (the delivery on
  // export); the other side is the city recorded on the shipment.
  const isExport = item?.operation_type === 'export'
  const shipmentPortId = item?.port_of_entry_id ?? null
  const shipmentPortCity =
    places.ports.find((port) => port.id === shipmentPortId)?.city_id ??
    item?.port_of_entry?.city_id ??
    null
  const portPlace: OrderPlaceValue | null =
    shipmentPortId && shipmentPortCity ? { portId: shipmentPortId, cityId: shipmentPortCity } : null
  const defaultPickup: OrderPlaceValue =
    !isExport && portPlace ? portPlace : { portId: null, cityId: item?.delivery.pickup_city_id ?? 0 }
  const defaultDelivery: OrderPlaceValue =
    isExport && portPlace ? portPlace : { portId: null, cityId: item?.delivery.delivery_city_id ?? 0 }
  const defaultsReady = Boolean(item) && !places.isLoading

  useEffect(() => {
    if (!item || !defaultsReady) return
    reset({
      ...EMPTY_CREATE_TRANSPORT_ORDER_FORM,
      pickup_port_id: defaultPickup.portId,
      pickup_city_id: defaultPickup.cityId,
      delivery_port_id: defaultDelivery.portId,
      delivery_city_id: defaultDelivery.cityId,
      pickup_location_url: item.delivery.pickup_location_url ?? '',
      location_url: item.delivery.location_url ?? '',
      receiver_name: item.delivery.recipient_name ?? '',
      receiver_phone: item.delivery.recipient_phone ?? '',
      required_pickup_at: toDateTimeLocal(item.expected_departure_at),
      required_delivery_at: toDateTimeLocal(item.delivery.requested_delivery_at),
    })
    // Defaults are derived from `item` + loaded places; run once they settle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, defaultsReady, reset])

  const [pickupPortId, pickupCityId, deliveryPortId, deliveryCityId, executionType, carrierId] = useWatch({
    control,
    name: ['pickup_port_id', 'pickup_city_id', 'delivery_port_id', 'delivery_city_id', 'execution_type', 'carrier_id'],
  })

  if (!shipmentId) {
    return <div className="p-8 text-center text-slate-500">{t('الشحنة غير محددة')}</div>
  }

  if (isItemLoading || (item && !defaultsReady) || (canListOrders && isOrderLookupLoading)) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError || !item) {
    return (
      <div className="flex h-80 flex-col items-center justify-center gap-3">
        <AlertCircle className="h-10 w-10 text-red-500" />
        <p className="font-medium text-slate-800">{t('تعذر تحميل بيانات الشحنة')}</p>
        <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        <Link to="/transport/work-queue" className="btn-primary btn-sm">
          {t('العودة إلى قائمة العمل')}
        </Link>
      </div>
    )
  }

  const identity = getCreateOrderShipmentIdentity(item)

  if (activeOrder) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <CreateOrderPageHeader identity={identity} />
        <div className="max-w-xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm font-semibold text-slate-800">{t('يوجد أمر نقل قائم لهذه المعاملة')}</p>
          <p className="mt-1 text-xs text-slate-600">
            {t('الرقم:')}{' '}
            <span dir="ltr" className="font-mono [unicode-bidi:isolate]">
              {activeOrder.order_number}
            </span>
          </p>
          <Link to={transportOrderDailyPath(activeOrder.id, seaContainer)} className="btn-primary btn-sm mt-3">
            {seaContainer ? t('تشغيل الحاويات') : t('فتح أمر النقل')}
          </Link>
        </div>
      </div>
    )
  }

  const onSubmit = (data: FormValues) => {
    setSubmitError(null)
    createOrder(createTransportOrderFromShipmentFormToPayload(shipmentId, data), {
      // Containers → the containers screen; anything else → plan its first trip.
      onSuccess: (created) =>
        navigate(
          seaContainer
            ? transportOrderDailyPath(created.id, true)
            : `/transport/orders/${created.id}/trips/create`
        ),
      onError: (err) => {
        const fieldErrors = getValidationErrors(err)
        if (fieldErrors) applyServerValidationErrors(fieldErrors, setError)
        setSubmitError(getErrorMessage(err, t('فشل إنشاء أمر النقل')))
        if (axios.isAxiosError(err) && err.response?.status === 409) void refetchActiveOrder()
      },
    })
  }

  const pickupValue: OrderPlaceValue = { portId: pickupPortId ?? null, cityId: pickupCityId ?? 0 }
  const deliveryValue: OrderPlaceValue = { portId: deliveryPortId ?? null, cityId: deliveryCityId ?? 0 }
  const sourceOf = (current: OrderPlaceValue, original: OrderPlaceValue): PlaceSource => {
    if (current.cityId <= 0) return null
    if (current.portId === original.portId && current.cityId === original.cityId) {
      return original.portId ? 'port' : 'shipment'
    }
    return 'edited'
  }

  const pickupName = placeLabel(pickupValue, places.ports, places.cities)
  const deliveryName = placeLabel(deliveryValue, places.ports, places.cities)
  const checks = [
    { label: t('موقع الاستلام'), done: pickupValue.cityId > 0 },
    { label: t('موقع التسليم'), done: deliveryValue.cityId > 0 },
    ...(executionType === 'external' ? [{ label: t('الناقل الخارجي'), done: Boolean(carrierId) }] : []),
  ]
  const missing = checks.filter((check) => !check.done)

  const setPlace = (side: 'pickup' | 'delivery', next: OrderPlaceValue) => {
    setValue(`${side}_port_id`, next.portId, { shouldDirty: true })
    setValue(`${side}_city_id`, next.cityId, { shouldDirty: true, shouldValidate: true })
  }

  return (
    <div className="mx-auto max-w-6xl pb-2">
      <CreateOrderPageHeader identity={identity} />

      <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0 space-y-4">
            {/* 1 — Execution */}
            <Card icon={<Truck className="h-4 w-4" />} title={t('التنفيذ')}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label={t('نوع التنفيذ')} required>
                  <Segmented
                    name="execution_type"
                    options={TRANSPORT_EXECUTION_TYPE_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
                    value={executionType}
                    disabled={isPending}
                    onChange={(value) => {
                      setValue('execution_type', value as FormValues['execution_type'], { shouldDirty: true })
                      if (value !== 'external') setValue('carrier_id', null)
                    }}
                  />
                </Field>
                <Field label={t('الأولوية')}>
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <Segmented
                        name="priority"
                        options={TRANSPORT_ORDER_PRIORITY_OPTIONS.map((o) => ({ value: String(o.value), label: t(o.label) }))}
                        value={String(field.value ?? 0)}
                        disabled={isPending}
                        tone={(value) => (value === '2' ? 'danger' : value === '1' ? 'warning' : 'default')}
                        onChange={(value) => field.onChange(Number(value))}
                      />
                    )}
                  />
                </Field>
                {executionType === 'external' ? (
                  <Field label={t('الناقل الخارجي')} required error={errors.carrier_id?.message} className="md:col-span-2">
                    {canListCarriers ? (
                      <Controller
                        name="carrier_id"
                        control={control}
                        render={({ field }) => (
                          <CarrierSelect
                            value={field.value ?? null}
                            onChange={(id) => field.onChange(id)}
                            disabled={isPending}
                            required
                            activeOnly
                          />
                        )}
                      />
                    ) : (
                      <p className="text-xs text-amber-700">{t('لا تملك صلاحية عرض الناقلين.')}</p>
                    )}
                  </Field>
                ) : null}
              </div>
            </Card>

            {/* 2 — Route & schedule */}
            <Card
              icon={<Navigation className="h-4 w-4" />}
              title={t('المسار والمواعيد')}
              description={
                isExport
                  ? t('عملية تصدير: الميناء هو موقع التسليم.')
                  : t('موقع الاستلام هو ميناء الشحنة افتراضيًا، ويمكن تغييره.')
              }
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
                <RouteStop
                  tone="pickup"
                  title={t('الاستلام')}
                  source={sourceOf(pickupValue, defaultPickup)}
                  placeField={
                    <Field label={t('موقع الاستلام')} required error={errors.pickup_city_id?.message}>
                      <OrderPlaceSelect
                        value={pickupValue}
                        onChange={(next) => setPlace('pickup', next)}
                        ports={places.ports}
                        cities={places.cities}
                        disabled={isPending}
                        invalid={Boolean(errors.pickup_city_id)}
                      />
                    </Field>
                  }
                  dateField={
                    <Field label={t('موعد الاستلام')} optional>
                      <input
                        type="datetime-local"
                        className="input h-10 w-full"
                        disabled={isPending}
                        {...register('required_pickup_at')}
                      />
                    </Field>
                  }
                  mapField={
                    <MapLinkField
                      label={t('رابط خريطة الاستلام')}
                      initiallyOpen={Boolean(item.delivery.pickup_location_url)}
                      error={errors.pickup_location_url?.message}
                      input={
                        <input
                          className="input h-9 w-full text-sm"
                          dir="ltr"
                          placeholder="https://maps.google.com/..."
                          disabled={isPending}
                          {...register('pickup_location_url')}
                        />
                      }
                    />
                  }
                />

                <div className="hidden items-center justify-center md:flex" aria-hidden>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-50 text-navy-700">
                    <ArrowLeft className="h-4 w-4 ltr:rotate-180" />
                  </span>
                </div>

                <RouteStop
                  tone="delivery"
                  title={t('التسليم')}
                  source={sourceOf(deliveryValue, defaultDelivery)}
                  placeField={
                    <Field label={t('موقع التسليم')} required error={errors.delivery_city_id?.message}>
                      <OrderPlaceSelect
                        value={deliveryValue}
                        onChange={(next) => setPlace('delivery', next)}
                        ports={places.ports}
                        cities={places.cities}
                        disabled={isPending}
                        invalid={Boolean(errors.delivery_city_id)}
                      />
                    </Field>
                  }
                  dateField={
                    <Field label={t('موعد التسليم')} optional error={errors.required_delivery_at?.message}>
                      <input
                        type="datetime-local"
                        className={cn('input h-10 w-full', errors.required_delivery_at && 'input-error')}
                        disabled={isPending}
                        {...register('required_delivery_at')}
                      />
                    </Field>
                  }
                  mapField={
                    <MapLinkField
                      label={t('رابط خريطة التسليم')}
                      initiallyOpen={Boolean(item.delivery.location_url)}
                      error={errors.location_url?.message}
                      input={
                        <input
                          className="input h-9 w-full text-sm"
                          dir="ltr"
                          placeholder="https://maps.google.com/..."
                          disabled={isPending}
                          {...register('location_url')}
                        />
                      }
                    />
                  }
                />
              </div>
            </Card>

            {/* 3 — Receiver & instructions */}
            <Card icon={<UserRound className="h-4 w-4" />} title={t('المستلم والتعليمات')}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={t('اسم المستلم')} optional error={errors.receiver_name?.message}>
                  <input className="input h-10 w-full" disabled={isPending} {...register('receiver_name')} />
                </Field>
                <Field label={t('هاتف المستلم')} optional error={errors.receiver_phone?.message}>
                  <input
                    className="input h-10 w-full"
                    dir="ltr"
                    inputMode="tel"
                    disabled={isPending}
                    {...register('receiver_phone')}
                  />
                </Field>
                <Field label={t('تعليمات للسائق')} optional className="sm:col-span-2">
                  <textarea
                    rows={2}
                    className="input w-full"
                    placeholder={t('مثال: الدخول من البوابة 3، الاتصال قبل الوصول بساعة')}
                    disabled={isPending}
                    {...register('instructions')}
                  />
                </Field>
                <details className="group sm:col-span-2">
                  <summary className="cursor-pointer select-none text-xs font-medium text-navy-700 hover:underline">
                    {t('ملاحظات داخلية (اختياري)')}
                  </summary>
                  <textarea rows={2} className="input mt-2 w-full" disabled={isPending} {...register('notes')} />
                </details>
              </div>
            </Card>

            {submitError ? (
              <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">{submitError}</p>
            ) : null}
          </div>

          <SummarySidebar identity={identity} pickupName={pickupName} deliveryName={deliveryName} checks={checks} />
        </div>

        <div className="sticky bottom-0 z-10 mt-4 flex flex-col gap-2 border-t border-slate-200 bg-white/95 px-1 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className={cn('text-xs', missing.length > 0 ? 'text-slate-500' : 'text-emerald-700')}>
            {missing.length > 0
              ? `${t('المطلوب قبل الإنشاء:')} ${missing.map((check) => check.label).join('، ')}`
              : t('البيانات المطلوبة مكتملة')}
          </p>
          <div className="flex justify-end gap-2">
            <Link to="/transport/work-queue" className="btn-secondary">
              {t('إلغاء')}
            </Link>
            <button type="submit" className="btn-primary min-w-[150px]" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t('إنشاء أمر النقل')}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Card({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <header className="flex items-start gap-2.5 border-b border-slate-100 px-4 py-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-slate-500">{description}</p> : null}
        </div>
      </header>
      <div className="p-4">{children}</div>
    </section>
  )
}

function Field({
  label,
  required,
  optional,
  error,
  className,
  children,
}: {
  label: string
  required?: boolean
  optional?: boolean
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label className={cn('flex items-center gap-1.5 text-sm', required ? 'font-semibold text-slate-800' : 'text-slate-600')}>
        {label}
        {required ? <span className="text-navy-700">*</span> : null}
        {optional ? <span className="text-[11px] font-normal text-slate-400">{t('اختياري')}</span> : null}
      </label>
      {children}
      {error ? <p className="text-xs text-red-600">{t(error)}</p> : null}
    </div>
  )
}

function Segmented({
  name,
  options,
  value,
  onChange,
  disabled,
  tone,
}: {
  name: string
  options: Array<{ value: string; label: string }>
  value: string | undefined
  onChange: (value: string) => void
  disabled?: boolean
  tone?: (value: string) => 'default' | 'warning' | 'danger'
}) {
  return (
    <div role="radiogroup" aria-label={name} className="inline-flex w-full rounded-xl bg-slate-100 p-1">
      {options.map((option) => {
        const active = value === option.value
        const kind = tone?.(option.value) ?? 'default'
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex-1 rounded-lg px-3 py-1.5 text-sm transition-colors',
              active
                ? cn(
                    'bg-white font-semibold shadow-sm',
                    kind === 'danger' ? 'text-red-700' : kind === 'warning' ? 'text-amber-700' : 'text-navy-800'
                  )
                : 'text-slate-500 hover:text-slate-700'
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function RouteStop({
  tone,
  title,
  source,
  placeField,
  dateField,
  mapField,
}: {
  tone: 'pickup' | 'delivery'
  title: string
  source: PlaceSource
  placeField: ReactNode
  dateField: ReactNode
  mapField: ReactNode
}) {
  const sourceText =
    source === 'port' ? t('من ميناء الشحنة') : source === 'shipment' ? t('من الشحنة') : source === 'edited' ? t('معدّل') : null
  return (
    <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
          {tone === 'pickup' ? (
            <Circle className="h-3 w-3 fill-navy-700 text-navy-700" />
          ) : (
            <MapPin className="h-3.5 w-3.5 text-navy-700" />
          )}
          {title}
        </span>
        {sourceText ? (
          <span className={cn('text-[11px]', source === 'edited' ? 'text-amber-700' : 'text-slate-400')}>{sourceText}</span>
        ) : null}
      </div>
      {placeField}
      <div className="flex items-start gap-2">
        <CalendarClock className="mt-8 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
        <div className="min-w-0 flex-1">{dateField}</div>
      </div>
      {mapField}
    </div>
  )
}

function MapLinkField({
  label,
  input,
  initiallyOpen,
  error,
}: {
  label: string
  input: ReactNode
  initiallyOpen: boolean
  error?: string
}) {
  const [open, setOpen] = useState(initiallyOpen || Boolean(error))
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs font-medium text-navy-700 hover:underline">
        {t('+ رابط خرائط جوجل')}
      </button>
    )
  }
  return (
    <div className="space-y-1">
      <p className="text-xs text-slate-500">{label}</p>
      {input}
      {error ? <p className="text-xs text-red-600">{t(error)}</p> : null}
    </div>
  )
}

function SummarySidebar({
  identity,
  pickupName,
  deliveryName,
  checks,
}: {
  identity: CreateOrderShipmentIdentity
  pickupName: string | null
  deliveryName: string | null
  checks: Array<{ label: string; done: boolean }>
}) {
  return (
    <aside
      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)] lg:sticky lg:top-20"
      aria-label={t('ملخص أمر النقل')}
    >
      <h2 className="text-sm font-semibold text-slate-900">{t('ملخص')}</h2>
      <dl className="mt-3 space-y-2 text-sm">
        <Row label={t('المعاملة')}>
          <span dir="ltr" className="font-mono font-semibold [unicode-bidi:isolate]">
            {identity.transactionNumber}
          </span>
        </Row>
        {identity.clientName ? <Row label={t('العميل')}>{identity.clientName}</Row> : null}
        {identity.shipmentMode || identity.cargoForm ? (
          <Row label={t('النوع')}>
            <CreateOrderTypeBadges mode={identity.shipmentMode} cargoForm={identity.cargoForm} />
          </Row>
        ) : null}
        {identity.blNumber ? (
          <Row label="B/L">
            <span dir="ltr" className="[unicode-bidi:isolate]">
              {identity.blNumber}
            </span>
          </Row>
        ) : null}
        {identity.containerCountLabel ? <Row label={t('الحاويات')}>{identity.containerCountLabel}</Row> : null}
      </dl>

      <div className="mt-4 rounded-xl bg-slate-50 p-3">
        <p className="text-[11px] font-semibold text-slate-500">{t('المسار')}</p>
        <p className="mt-1 text-sm font-medium text-slate-800">{pickupName ?? '—'}</p>
        <p className="my-0.5 text-xs text-slate-400">↓</p>
        <p className="text-sm font-medium text-slate-800">{deliveryName ?? '—'}</p>
      </div>

      <ul className="mt-4 space-y-1">
        {checks.map((check) => (
          <li
            key={check.label}
            className={cn('flex items-center gap-1.5 text-xs', check.done ? 'text-slate-700' : 'text-slate-400')}
          >
            {check.done ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Circle className="h-3 w-3 text-slate-300" />
            )}
            {check.label}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] leading-5 text-slate-500">
        {t('إنشاء الأمر يفتح مهمة النقل، ولا يعني أن كل الحاويات جاهزة للتشغيل.')}
      </p>
    </aside>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <dt className="w-16 shrink-0 pt-0.5 text-xs text-slate-500">{label}</dt>
      <dd className="min-w-0 flex-1 text-sm text-slate-800">{children}</dd>
    </div>
  )
}
