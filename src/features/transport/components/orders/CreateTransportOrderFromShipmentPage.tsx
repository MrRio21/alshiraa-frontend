import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, Loader2 } from 'lucide-react'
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
import { formatTransportCityName, formatTransportMoney } from '../../utils/transportOrder.helpers'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportOrderDailyPath } from '../../utils/containerWorkspace.helpers'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { TransportLocationSelect } from '../shared/TransportLocationSelect'
import { CreateOrderPageHeader } from './CreateOrderPageHeader'
import {
  getCreateOrderShipmentIdentity,
  type CreateOrderShipmentIdentity,
} from './createOrderShipmentIdentity'
import {
  useCreateOrderContractTransportPrice,
  type CreateOrderContractPriceState,
} from './useCreateOrderContractTransportPrice'
import { t } from '@/i18n/t'

const EMPTY_FORM: CreateTransportOrderFromShipmentFormInput = {
  pickup_city_id: 0,
  delivery_city_id: 0,
  pickup_location_id: null,
  delivery_location_id: null,
  pickup_location_url: '',
  location_url: '',
  receiver_name: '',
  receiver_phone: '',
  customer_price: undefined as unknown as number,
}

const CITY_SELECT_CLASS = 'input h-9 w-full py-1.5'

const REQUIRED_CHECKS = [
  { key: 'pickup', label: 'مدينة الاستلام' },
  { key: 'delivery', label: 'مدينة التسليم' },
  { key: 'price', label: 'سعر العميل' },
] as const

export function CreateTransportOrderFromShipmentPage() {
  const { shipmentId: shipmentIdParam } = useParams()
  const shipmentId = shipmentIdParam ? Number.parseInt(shipmentIdParam, 10) : 0
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canListOrders = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [showPickupMaps, setShowPickupMaps] = useState(false)
  const [openDeliveryMaps, setOpenDeliveryMaps] = useState(false)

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
  const customerPrice = useWatch({ control, name: 'customer_price' })
  const pickupCityManualRef = useRef(false)
  const contractPrice = useCreateOrderContractTransportPrice({
    clientId: item?.client?.id ?? defaults.shipment?.client_id ?? 0,
    clientContractId:
      defaults.shipment?.client_contract_id ?? defaults.shipment?.contract?.id ?? null,
    pickupCityId: pickupCityId || 0,
    deliveryCityId: deliveryCityId || 0,
    cargoForm: item?.cargo_form ?? defaults.shipment?.cargo_form,
    isContainerCargo: Boolean(item?.cargo?.is_container_cargo),
  })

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
      customer_price: undefined as unknown as number,
    })
  }, [item, defaults.isReady, defaults.pickupCityId, defaults.pickupLocationId, reset])

  if (!shipmentId) {
    return <div className="p-8 text-center text-slate-500">{t('الشحنة غير محددة')}</div>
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
        <p className="font-medium text-slate-800">{t('تعذر تحميل بيانات الشحنة')}</p>
        <p className="text-sm text-slate-500">{getErrorMessage(error)}</p>
        <Link to="/transport/work-queue" className="btn-primary btn-sm">
          
          {t('العودة إلى قائمة العمل')}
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

  const identity = getCreateOrderShipmentIdentity(item, defaults.shipment)

  if (activeOrder) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <CreateOrderPageHeader identity={identity} />
        <div className="max-w-xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm font-semibold text-slate-800">{t('يوجد أمر نقل قائم لهذه المعاملة')}</p>
          <p className="mt-1 text-xs text-slate-600">
            
            {t('الرقم:')}{' '}
            <span dir="ltr" className="font-mono [unicode-bidi:isolate]">
              {activeOrder.order_number}
            </span>
          </p>
          <Link
            to={transportOrderDailyPath(activeOrder.id, seaContainer)}
            className="btn-primary btn-sm mt-3"
          >
            {seaContainer ? t('تشغيل الحاويات') : t('فتح أمر النقل')}
          </Link>
          {seaContainer && (
            <Link
              to={`/transport/orders/${activeOrder.id}`}
              className="mt-2 block text-xs font-medium text-slate-500 hover:text-navy-700 hover:underline"
            >
              
              {t('تفاصيل الأمر')}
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
        setSubmitError(getErrorMessage(err, t('فشل إنشاء أمر النقل')))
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

  const pickupReady = pickupCityId > 0
  const deliveryReady = deliveryCityId > 0
  const priceReady =
    typeof customerPrice === 'number' && !Number.isNaN(customerPrice) && customerPrice > 0
  const readiness = {
    pickup: pickupReady,
    delivery: deliveryReady,
    price: priceReady,
  }
  const missingRequired = REQUIRED_CHECKS.filter((check) => !readiness[check.key]).map(
    (check) => check.label
  )

  const pickupCityName = resolveCityName(pickupCityId, defaults.cities, [
    defaults.pickupCityFallback,
  ])
  const deliveryCityName = resolveCityName(deliveryCityId, defaults.cities, [deliveryFallback])
  const routeSummary = getRouteSummary(
    pickupReady,
    deliveryReady,
    pickupCityName,
    deliveryCityName
  )

  return (
    <div className="mx-auto max-w-6xl">
      <CreateOrderPageHeader identity={identity} />

      <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,11fr)_minmax(15rem,4fr)]">
          <div className="min-w-0 space-y-2.5">
            <section className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              <h2 className="text-sm font-semibold text-slate-900">{t('المسار')}</h2>
              <div className="mt-2 grid grid-cols-1 gap-x-5 gap-y-2 md:grid-cols-2">
                <div className="space-y-2 md:border-l md:border-slate-100 md:ps-5">
                  <h3 className="text-xs font-semibold text-slate-600">{t('الاستلام')}</h3>
                  <Field
                    label={t('مدينة الاستلام')}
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
                          emptyLabel={t('اختر المدينة')}
                          className={cn(CITY_SELECT_CLASS, errors.pickup_city_id && 'input-error')}
                          selectedFallback={defaults.pickupCityFallback}
                          disabled={isPending}
                        />
                      )}
                    />
                  </Field>
                  <Field label={t('الموقع')} optional source={pickupLocationSource}>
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
                          placeholder={t('اختر موقعًا محفوظًا...')}
                          selectedFallback={defaults.pickupLocationFallback}
                        />
                      )}
                    />
                    {pickupMapsVisible ? (
                      <div className="pt-1.5">
                        <input
                          className={cn(
                            'input h-9 py-1.5',
                            errors.pickup_location_url && 'input-error'
                          )}
                          dir="ltr"
                          placeholder="https://maps.google.com/..."
                          disabled={isPending}
                          aria-label={t('موقع استلام يدوي')}
                          {...register('pickup_location_url')}
                        />
                        {errors.pickup_location_url?.message ? (
                          <p className="mt-1 text-xs text-red-600">
                            {errors.pickup_location_url.message}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <ManualLocationToggle onClick={() => setShowPickupMaps(true)} />
                    )}
                  </Field>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-600">{t('التسليم')}</h3>
                  <Field
                    label={t('مدينة التسليم')}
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
                          emptyLabel={t('اختر المدينة')}
                          className={cn(CITY_SELECT_CLASS, errors.delivery_city_id && 'input-error')}
                          selectedFallback={deliveryFallback}
                          disabled={isPending}
                        />
                      )}
                    />
                  </Field>
                  <Field label={t('الموقع')} optional>
                    {deliveryCityId > 0 ? (
                      <Controller
                        name="delivery_location_id"
                        control={control}
                        render={({ field }) => (
                          <TransportLocationSelect
                            value={field.value}
                            onChange={field.onChange}
                            disabled={isPending}
                            placeholder={t('اختر موقعًا محفوظًا...')}
                          />
                        )}
                      />
                    ) : null}
                    {deliveryMapsVisible ? (
                      <div className="pt-1.5">
                        <input
                          className={cn(
                            'input h-9 py-1.5 text-slate-800',
                            errors.location_url && 'input-error'
                          )}
                          dir="ltr"
                          placeholder="https://maps.google.com/..."
                          disabled={isPending}
                          aria-label={t('موقع تسليم يدوي')}
                          {...register('location_url')}
                        />
                        {errors.location_url?.message ? (
                          <p className="mt-1 text-xs text-red-600">{errors.location_url.message}</p>
                        ) : null}
                        {deliveryMapsSource ? (
                          <div className="mt-1">
                            <SourceHint kind={deliveryMapsSource} />
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <ManualLocationToggle onClick={() => setOpenDeliveryMaps(true)} />
                    )}
                  </Field>
                </div>
              </div>

              <p
                className={cn(
                  'mt-2 border-t border-slate-100 pt-2 text-sm',
                  routeSummary.complete ? 'text-slate-800' : 'text-slate-400'
                )}
              >
                <span className="ms-2 text-xs font-medium text-slate-500">{t('المسار')}</span>
                {routeSummary.complete ? (
                  <RouteLabel value={routeSummary.text} />
                ) : (
                  routeSummary.text
                )}
              </p>
            </section>

            <section className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              <h2 className="text-sm font-semibold text-slate-900">{t('سعر النقل')}</h2>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
                <Field
                  label={t('سعر العميل')}
                  required
                  error={errors.customer_price?.message}
                  className="min-w-0 sm:max-w-sm sm:flex-1"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      className={cn(
                        'input h-9 w-full max-w-xs py-1.5',
                        errors.customer_price && 'input-error'
                      )}
                      dir="ltr"
                      placeholder="0.00"
                      disabled={isPending}
                      {...register('customer_price', { valueAsNumber: true })}
                    />
                    <span
                      dir="ltr"
                      className="shrink-0 text-sm text-slate-500 [unicode-bidi:isolate]"
                    >
                      SAR
                    </span>
                  </div>
                </Field>
                <div className="shrink-0 space-y-0.5 text-start sm:min-w-[11rem]">
                  <p className="text-sm text-slate-600">{t('سعر العقد')}</p>
                  <ContractPriceValue state={contractPrice} />
                </div>
              </div>
              {contractPrice.status === 'matched' ? (
                <p className="mt-1.5 text-[11px] text-slate-400">
                  
                  {t('لا يمكن أن يكون سعر العميل أقل من سعر العقد')}
                </p>
              ) : null}
            </section>

            <section className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              <h2 className="text-sm font-medium text-slate-700">{t('بيانات المستلم')}</h2>
              <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Field
                  label={t('اسم المستلم')}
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
                  label={t('هاتف المستلم')}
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

            {submitError ? (
              <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
                {submitError}
              </p>
            ) : null}
          </div>

          <CreateOrderSummarySidebar
            identity={identity}
            routeSummary={routeSummary}
            readiness={readiness}
          />
        </div>

        <div className="sticky bottom-0 z-10 mt-3 flex flex-col gap-2 border-t border-slate-200 bg-[#f0f4f8]/95 py-2.5 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p
            className={cn(
              'text-xs',
              missingRequired.length > 0 ? 'text-slate-500' : 'text-emerald-700'
            )}
          >
            {missingRequired.length > 0
              ? `المطلوب قبل الإنشاء: ${missingRequired.join('، ')}`
              : t('البيانات المطلوبة مكتملة')}
          </p>
          <div className="flex justify-end gap-2">
            <Link to="/transport/work-queue" className="btn-secondary">
              
              {t('إلغاء')}
            </Link>
            <button type="submit" className="btn-primary" disabled={isPending}>
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              
              {t('إنشاء أمر النقل')}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

function ContractPriceValue({ state }: { state: CreateOrderContractPriceState }) {
  if (state.status === 'need-route') {
    return <p className="text-xs text-slate-400">{t('حدد المسار لعرض سعر العقد')}</p>
  }
  if (state.status === 'loading') {
    return (
      <p className="flex items-center justify-end gap-1.5 text-xs text-slate-400">
        <Loader2 className="h-3 w-3 animate-spin" />
        
        {t('جارٍ التحميل')}
      </p>
    )
  }
  if (state.status === 'matched') {
    return (
      <p
        dir="ltr"
        className="font-mono text-sm font-semibold text-slate-800 [unicode-bidi:isolate]"
      >
        {formatTransportMoney(state.price, 'SAR')}
      </p>
    )
  }
  return <p className="text-xs text-slate-400">{t('لا يوجد سعر عقد مطابق')}</p>
}

function CreateOrderSummarySidebar({
  identity,
  routeSummary,
  readiness,
}: {
  identity: CreateOrderShipmentIdentity
  routeSummary: RouteSummary
  readiness: { pickup: boolean; delivery: boolean; price: boolean }
}) {
  return (
    <aside
      className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto"
      aria-label={t('ملخص أمر النقل')}
    >
      <h2 className="text-sm font-semibold text-slate-900">{t('ملخص أمر النقل')}</h2>

      <dl className="mt-2.5 space-y-1 text-sm">
        <SidebarRow
          label={t('المعاملة')}
          value={
            <span dir="ltr" className="font-mono font-semibold [unicode-bidi:isolate]">
              {identity.transactionNumber}
            </span>
          }
        />
        {identity.clientName ? <SidebarRow label={t('العميل')} value={identity.clientName} /> : null}
        {identity.typeLine ? <SidebarRow label={t('النوع')} value={identity.typeLine} /> : null}
        {identity.blNumber ? (
          <SidebarRow
            label="B/L"
            value={
              <span dir="ltr" className="[unicode-bidi:isolate]">
                {identity.blNumber}
              </span>
            }
          />
        ) : null}
        {identity.containerCountLabel ? (
          <SidebarRow label={t('الحاويات')} value={identity.containerCountLabel} />
        ) : null}
        {identity.bayanNumber ? (
          <SidebarRow
            label={t('البيان')}
            value={
              <span dir="ltr" className="text-xs text-slate-500 [unicode-bidi:isolate]">
                {identity.bayanNumber}
              </span>
            }
            muted
          />
        ) : null}
      </dl>

      <div className="mt-2.5 border-t border-slate-100 pt-2.5">
        <p className="text-xs font-semibold text-slate-600">{t('المسار')}</p>
        <p
          className={cn(
            'mt-1',
            routeSummary.complete ? 'text-sm font-medium text-slate-800' : 'text-xs text-slate-400'
          )}
        >
          {routeSummary.complete ? <RouteLabel value={routeSummary.text} /> : routeSummary.text}
        </p>
      </div>

      <div className="mt-2.5 border-t border-slate-100 pt-2.5">
        <p className="text-xs font-semibold text-slate-600">{t('جاهزية الإنشاء')}</p>
        <ul className="mt-1.5 space-y-0.5">
          {REQUIRED_CHECKS.map((check) => (
            <li
              key={check.key}
              className={cn(
                'flex items-center gap-1.5 text-xs leading-5',
                readiness[check.key] ? 'text-slate-700' : 'text-slate-400'
              )}
            >
              <span
                className={cn(
                  'w-3.5 shrink-0 text-center text-[11px]',
                  readiness[check.key] ? 'text-emerald-700' : 'text-slate-300'
                )}
                aria-hidden
              >
                {readiness[check.key] ? '✓' : '○'}
              </span>
              {t(check.label)}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}

function SidebarRow({
  label,
  value,
  muted,
}: {
  label: string
  value: ReactNode
  muted?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="shrink-0 text-xs text-slate-500">{label}</dt>
      <dd className={cn('min-w-0 text-slate-800', muted && 'text-slate-500')}>{value}</dd>
    </div>
  )
}

function RouteLabel({ value }: { value: string }) {
  const parts = value.split(' → ')
  if (parts.length !== 2) return <span>{value}</span>
  return (
    <span dir="ltr" className="inline-flex items-center gap-1.5 [unicode-bidi:isolate]">
      <span>{parts[0]}</span>
      <span aria-hidden className="text-slate-400">
        →
      </span>
      <span>{parts[1]}</span>
    </span>
  )
}

function Field({
  label,
  required,
  optional,
  source,
  error,
  className,
  children,
}: {
  label: string
  required?: boolean
  optional?: boolean
  source?: SourceKind
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-0.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <label
          className={cn('text-sm', required ? 'font-semibold text-slate-800' : 'text-slate-600')}
        >
          {label}
          {required ? <span className="me-1 text-navy-700">*</span> : null}
          {optional ? (
            <span className="me-1.5 text-[11px] font-normal text-slate-400">{t('اختياري')}</span>
          ) : null}
        </label>
        <SourceHint kind={source} />
      </div>
      {children}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  )
}

function ManualLocationToggle({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-0.5 text-xs font-medium text-navy-700 hover:underline"
    >
      
      {t('+ إدخال موقع يدوي')}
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

type RouteSummary = {
  complete: boolean
  text: string
}

function getRouteSummary(
  pickupReady: boolean,
  deliveryReady: boolean,
  pickupName: string | null,
  deliveryName: string | null
): RouteSummary {
  if (pickupReady && deliveryReady) {
    if (pickupName && deliveryName) {
      return { complete: true, text: `${pickupName} → ${deliveryName}` }
    }
    return { complete: true, text: `${pickupName ?? t('الاستلام')} → ${deliveryName ?? t('التسليم')}` }
  }
  if (pickupReady) return { complete: false, text: t('حدد مدينة التسليم') }
  if (deliveryReady) return { complete: false, text: t('حدد مدينة الاستلام') }
  return { complete: false, text: t('حدد مدينة الاستلام والتسليم') }
}

function resolveCityName(
  id: number,
  cities: Array<{
    id: number
    name?: string | null
    name_ar?: string | null
    name_en?: string | null
  }>,
  fallbacks: Array<{ id: number; name: string } | null | undefined>
): string | null {
  if (!(id > 0)) return null
  for (const fallback of fallbacks) {
    if (fallback?.id === id && fallback.name.trim()) return fallback.name.trim()
  }
  const city = cities.find((entry) => entry.id === id)
  if (!city) return null
  return city.name_ar?.trim() || city.name?.trim() || city.name_en?.trim() || null
}
