import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, ChevronLeft, Loader2, MapPin, Plus, Truck, UserRound } from 'lucide-react'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { useAuthStore } from '@/store/authStore'
import {
  useActiveTransportOrderForShipment,
  useCreateTransportOrderFromShipment,
} from '../../hooks/useTransportOrders'
import {
  resolvePickupCityFromLocation,
  useCreateTransportOrderDefaults,
} from '../../hooks/useCreateTransportOrderDefaults'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import {
  createTransportOrderFromShipmentFormToPayload,
  createTransportOrderFromShipmentSchema,
  type CreateTransportOrderFromShipmentFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { formatTransportCityName } from '../../utils/transportOrder.helpers'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportOrderDailyPath } from '../../utils/containerWorkspace.helpers'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { TransportLocationSelect } from '../shared/TransportLocationSelect'
import { ShipmentOrderContextCard } from './ShipmentOrderContextCard'

const EMPTY_FORM: CreateTransportOrderFromShipmentFormInput = {
  pickup_city_id: 0,
  delivery_city_id: 0,
  pickup_location_id: null,
  delivery_location_id: null,
  pickup_location_url: '',
  location_url: '',
  receiver_name: '',
  receiver_phone: '',
}

const CITY_SELECT_CLASS = 'input h-9 w-full py-1.5'

export function CreateTransportOrderFromShipmentPage() {
  const { shipmentId: shipmentIdParam } = useParams()
  const shipmentId = shipmentIdParam ? Number.parseInt(shipmentIdParam, 10) : 0
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canListOrders = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [showPickupMaps, setShowPickupMaps] = useState(false)
  const [openDeliveryMaps, setOpenDeliveryMaps] = useState(false)
  const [openReceiver, setOpenReceiver] = useState(false)

  const { data: item, isLoading: isItemLoading, isError, error } = useTransportWorkQueueItem(
    shipmentId
  )
  const defaults = useCreateTransportOrderDefaults(shipmentId, item)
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
  } = useForm<CreateTransportOrderFromShipmentFormInput>({
    resolver: zodResolver(createTransportOrderFromShipmentSchema),
    defaultValues: EMPTY_FORM,
  })

  const pickupCityId = useWatch({ control, name: 'pickup_city_id' })
  const deliveryCityId = useWatch({ control, name: 'delivery_city_id' })
  const pickupLocationId = useWatch({ control, name: 'pickup_location_id' })
  const deliveryMapsUrl = useWatch({ control, name: 'location_url' }) ?? ''
  const receiverName = useWatch({ control, name: 'receiver_name' }) ?? ''
  const receiverPhone = useWatch({ control, name: 'receiver_phone' }) ?? ''
  const pickupCityManualRef = useRef(false)

  useEffect(() => {
    if (!item || !defaults.isReady) return
    pickupCityManualRef.current = false
    const shipmentMaps = item.delivery.location_url ?? ''
    const shipmentReceiverName = item.delivery.recipient_name ?? ''
    const shipmentReceiverPhone = item.delivery.recipient_phone ?? ''
    reset({
      pickup_city_id: defaults.pickupCityId,
      delivery_city_id: item.delivery.delivery_city_id ?? 0,
      pickup_location_id: defaults.pickupLocationId,
      delivery_location_id: null,
      pickup_location_url: '',
      location_url: shipmentMaps,
      receiver_name: shipmentReceiverName,
      receiver_phone: shipmentReceiverPhone,
    })
  }, [item, defaults.isReady, defaults.pickupCityId, defaults.pickupLocationId, reset])

  if (!shipmentId) {
    return <div className="p-8 text-center text-slate-500">الشحنة غير محددة</div>
  }

  if (isItemLoading || (item && !defaults.isReady)) {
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
        <p className="font-medium text-slate-800">تعذر تحميل بيانات الشحنة</p>
        <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        <Link to="/transport/work-queue" className="btn-primary btn-sm">
          العودة إلى قائمة العمل
        </Link>
      </div>
    )
  }

  if (canListOrders && isOrderLookupLoading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-navy-700" />
      </div>
    )
  }

  if (activeOrder) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" dir="rtl">
        <PageNav />
        <ShipmentOrderContextCard item={item} shipment={defaults.shipment} />
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm font-semibold text-slate-800">يوجد أمر نقل قائم لهذه المعاملة</p>
          <p className="mt-1 text-xs text-slate-600">
            الرقم:{' '}
            <span dir="ltr" className="font-mono [unicode-bidi:isolate]">
              {activeOrder.order_number}
            </span>
          </p>
          <Link
            to={transportOrderDailyPath(activeOrder.id, seaContainer)}
            className="btn-primary btn-sm mt-3"
          >
            {seaContainer ? 'تشغيل الحاويات' : 'فتح أمر النقل'}
          </Link>
          {seaContainer && (
            <Link
              to={`/transport/orders/${activeOrder.id}`}
              className="mt-2 block text-xs font-medium text-slate-500 hover:text-navy-700 hover:underline"
            >
              تفاصيل الأمر
            </Link>
          )}
        </div>
      </div>
    )
  }

  const onSubmit = (data: CreateTransportOrderFromShipmentFormInput) => {
    setSubmitError(null)
    createOrder(createTransportOrderFromShipmentFormToPayload(shipmentId, data), {
      onSuccess: (created) => navigate(transportOrderDailyPath(created.id, seaContainer)),
      onError: (err) => {
        const fieldErrors = getValidationErrors(err)
        if (fieldErrors) applyServerValidationErrors(fieldErrors, setError)
        setSubmitError(getErrorMessage(err, 'فشل إنشاء أمر النقل'))
        if (axios.isAxiosError(err) && err.response?.status === 409) {
          void refetchActiveOrder()
        }
      },
    })
  }

  const deliveryFallback = item.delivery.delivery_city
    ? {
        id: item.delivery.delivery_city.id,
        name:
          formatTransportCityName(item.delivery.delivery_city) ??
          `مدينة #${item.delivery.delivery_city.id}`,
      }
    : null

  const shipmentDeliveryCityId = item.delivery.delivery_city_id ?? 0
  const shipmentMaps = item.delivery.location_url?.trim() ?? ''
  const shipmentReceiverName = item.delivery.recipient_name?.trim() ?? ''
  const shipmentReceiverPhone = item.delivery.recipient_phone?.trim() ?? ''
  const pickupMapsVisible = showPickupMaps || Boolean(errors.pickup_location_url)
  const deliveryMapsVisible =
    openDeliveryMaps || Boolean(shipmentMaps) || Boolean(errors.location_url)
  const receiverVisible =
    openReceiver ||
    Boolean(shipmentReceiverName || shipmentReceiverPhone) ||
    Boolean(errors.receiver_name || errors.receiver_phone)

  const pickupCitySource = sourceKind(
    pickupCityId,
    defaults.pickupCityId,
    defaults.pickupCityId > 0,
    defaults.pickupCitySource === 'delivery' ? 'shipment' : defaults.pickupCitySource ?? 'port'
  )
  const pickupLocationSource = sourceKind(
    pickupLocationId ?? null,
    defaults.pickupLocationId,
    Boolean(defaults.pickupLocationId),
    'port'
  )
  const deliveryCitySource = sourceKind(
    deliveryCityId,
    shipmentDeliveryCityId,
    shipmentDeliveryCityId > 0,
    'shipment'
  )
  const deliveryMapsSource = sourceKind(
    deliveryMapsUrl.trim(),
    shipmentMaps,
    Boolean(shipmentMaps),
    'shipment'
  )
  const receiverNameSource = sourceKind(
    receiverName.trim(),
    shipmentReceiverName,
    Boolean(shipmentReceiverName),
    'shipment'
  )
  const receiverPhoneSource = sourceKind(
    receiverPhone.trim(),
    shipmentReceiverPhone,
    Boolean(shipmentReceiverPhone),
    'shipment'
  )

  const missingRequired = [
    pickupCityId > 0 ? null : 'مدينة الاستلام',
    deliveryCityId > 0 ? null : 'مدينة التسليم',
  ].filter(Boolean) as string[]

  return (
    <div className="mx-auto max-w-5xl" dir="rtl">
      <PageNav />
      <h1 className="sr-only">إنشاء أمر نقل</h1>
      <ShipmentOrderContextCard item={item} shipment={defaults.shipment} />

      <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:items-start">
          <PlanningPanel
            icon={<MapPin className="h-4 w-4" />}
            title="الاستلام"
            hint="من أين ستتحرك الشحنة"
          >
            <Field
              label="مدينة الاستلام"
              required
              source={pickupCitySource}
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
                    emptyLabel="اختر المدينة"
                    className={cn(CITY_SELECT_CLASS, errors.pickup_city_id && 'input-error')}
                    selectedFallback={defaults.pickupCityFallback}
                    disabled={isPending}
                  />
                )}
              />
            </Field>

            <Field label="موقع الاستلام" optional source={pickupLocationSource}>
              <Controller
                name="pickup_location_id"
                control={control}
                render={({ field }) => (
                  <TransportLocationSelect
                    value={field.value}
                    onChange={(id, location) => {
                      field.onChange(id)
                      if (pickupCityManualRef.current) return
                      const resolved = resolvePickupCityFromLocation(location, defaults.cities)
                      if (resolved.id > 0) {
                        setValue('pickup_city_id', resolved.id, { shouldValidate: true })
                      }
                    }}
                    disabled={isPending}
                    placeholder="اختر موقعًا محفوظًا..."
                    selectedFallback={defaults.pickupLocationFallback}
                  />
                )}
              />
            </Field>

            {pickupMapsVisible ? (
              <Field label="رابط خرائط" optional error={errors.pickup_location_url?.message}>
                <input
                  className={cn('input h-9 py-1.5', errors.pickup_location_url && 'input-error')}
                  dir="ltr"
                  placeholder="https://maps.google.com/..."
                  disabled={isPending}
                  {...register('pickup_location_url')}
                />
              </Field>
            ) : (
              <OptionalToggle onClick={() => setShowPickupMaps(true)}>
                أو أدخل رابط/موقع يدوي
              </OptionalToggle>
            )}
          </PlanningPanel>

          <PlanningPanel
            icon={<Truck className="h-4 w-4" />}
            title="التسليم"
            hint="إلى أين ستذهب"
          >
            <Field
              label="مدينة التسليم"
              required
              source={deliveryCitySource}
              error={errors.delivery_city_id?.message}
            >
              <Controller
                name="delivery_city_id"
                control={control}
                render={({ field }) => (
                  <CitySelect
                    value={field.value || null}
                    onChange={(id) => field.onChange(id ?? 0)}
                    allowEmpty
                    emptyLabel="اختر المدينة"
                    className={cn(CITY_SELECT_CLASS, errors.delivery_city_id && 'input-error')}
                    selectedFallback={deliveryFallback}
                    disabled={isPending}
                  />
                )}
              />
            </Field>

            {deliveryCityId > 0 ? (
              <Field label="موقع التسليم" optional>
                <Controller
                  name="delivery_location_id"
                  control={control}
                  render={({ field }) => (
                    <TransportLocationSelect
                      value={field.value}
                      onChange={field.onChange}
                      disabled={isPending}
                      placeholder="اختر موقعًا محفوظًا..."
                    />
                  )}
                />
              </Field>
            ) : null}

            {deliveryMapsVisible ? (
              <Field
                label="رابط خرائط"
                optional
                source={deliveryMapsSource}
                error={errors.location_url?.message}
              >
                <input
                  className={cn(
                    'input h-9 py-1.5 text-slate-800',
                    errors.location_url && 'input-error'
                  )}
                  dir="ltr"
                  placeholder="https://maps.google.com/..."
                  disabled={isPending}
                  {...register('location_url')}
                />
              </Field>
            ) : (
              <OptionalToggle onClick={() => setOpenDeliveryMaps(true)}>
                أو أدخل رابط/موقع يدوي
              </OptionalToggle>
            )}
          </PlanningPanel>
        </div>

        {receiverVisible ? (
          <section className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-3">
            <div className="mb-2 flex items-center gap-2">
              <UserRound className="h-4 w-4 text-navy-700" />
              <h2 className="text-sm font-semibold text-slate-800">المستلم</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field
                label="اسم المستلم"
                optional
                source={receiverNameSource}
                error={errors.receiver_name?.message}
              >
                <input
                  className={cn('input h-9 py-1.5', errors.receiver_name && 'input-error')}
                  disabled={isPending}
                  {...register('receiver_name')}
                />
              </Field>
              <Field
                label="هاتف المستلم"
                optional
                source={receiverPhoneSource}
                error={errors.receiver_phone?.message}
              >
                <input
                  className={cn('input h-9 py-1.5', errors.receiver_phone && 'input-error')}
                  dir="ltr"
                  disabled={isPending}
                  {...register('receiver_phone')}
                />
              </Field>
            </div>
          </section>
        ) : (
          <OptionalToggle onClick={() => setOpenReceiver(true)}>
            <Plus className="h-3.5 w-3.5" />
            بيانات المستلم
          </OptionalToggle>
        )}

        {submitError ? (
          <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
            {submitError}
          </p>
        ) : null}

        <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-2 border-t border-slate-200/80 bg-[#f0f4f8]/95 px-1 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            {missingRequired.length > 0
              ? `المطلوب قبل الإنشاء: ${missingRequired.join('، ')}`
              : 'المدينتان جاهزتان — يمكن إنشاء الأمر'}
          </p>
          <div className="flex justify-end gap-2">
            <Link to="/transport/work-queue" className="btn-secondary">
              إلغاء
            </Link>
            <button type="submit" className="btn-primary" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              إنشاء أمر النقل
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

function PageNav() {
  return (
    <div className="mb-3 flex items-center gap-1.5 text-sm text-slate-500">
      <Link to="/transport/work-queue" className="hover:text-navy-700">
        قائمة عمل النقل
      </Link>
      <ChevronLeft className="h-3.5 w-3.5" />
      <span className="text-slate-700">إنشاء أمر نقل</span>
    </div>
  )
}

function PlanningPanel({
  icon,
  title,
  hint,
  children,
}: {
  icon: ReactNode
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-slate-200/80 bg-white">
      <header className="flex items-center gap-2 border-b border-slate-100 px-3.5 py-2">
        <span className="text-navy-700">{icon}</span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold leading-none text-slate-800">{title}</h2>
          {hint ? <p className="mt-0.5 text-[11px] leading-none text-slate-500">{hint}</p> : null}
        </div>
      </header>
      <div className="space-y-3 p-3.5">{children}</div>
    </section>
  )
}

function Field({
  label,
  required,
  optional,
  source,
  error,
  children,
}: {
  label: string
  required?: boolean
  optional?: boolean
  source?: SourceKind
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className={cn('text-sm', required ? 'font-semibold text-slate-800' : 'text-slate-600')}>
          {label}
          {required ? <span className="mr-1 text-navy-700">*</span> : null}
          {optional ? <span className="mr-1.5 text-[11px] font-normal text-slate-400">اختياري</span> : null}
        </label>
        <SourceHint kind={source} />
      </div>
      {children}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  )
}

function OptionalToggle({
  onClick,
  children,
}: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 text-xs text-navy-700 hover:underline"
    >
      {children}
    </button>
  )
}

type SourceKind = 'shipment' | 'port' | 'location' | 'edited' | null

function sourceKind(
  current: string | number | null | undefined,
  original: string | number | null | undefined,
  hasOriginal: boolean,
  from: 'shipment' | 'port' | 'location'
): SourceKind {
  if (!hasOriginal) return current ? 'edited' : null
  if (current === original) return from
  if (current) return 'edited'
  return null
}

function SourceHint({ kind }: { kind?: SourceKind }) {
  if (!kind) return null
  const label =
    kind === 'shipment'
      ? 'من الشحنة'
      : kind === 'port'
        ? 'من منفذ الوصول'
        : kind === 'location'
          ? 'من الموقع'
          : 'معدّل للأمر'
  return (
    <span
      className={cn(
        'shrink-0 text-[11px]',
        kind === 'edited' ? 'text-amber-700' : 'text-slate-400'
      )}
    >
      {label}
    </span>
  )
}
