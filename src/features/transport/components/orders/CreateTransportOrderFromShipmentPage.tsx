import { useEffect, useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, Loader2 } from 'lucide-react'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import {
  useActiveTransportOrderForShipment,
  useCreateTransportOrderFromShipment,
} from '../../hooks/useTransportOrders'
import { useCreateTransportOrderDefaults } from '../../hooks/useCreateTransportOrderDefaults'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import {
  createTransportOrderFromShipmentFormToPayload,
  createTransportOrderFromShipmentSchema,
  EMPTY_TRANSPORT_ORDER_PLANNING_FORM,
  type CreateTransportOrderFromShipmentFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { formatTransportCityName } from '../../utils/transportOrder.helpers'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportOrderDailyPath } from '../../utils/containerWorkspace.helpers'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { CreateOrderPageHeader, CreateOrderTypeBadges } from './CreateOrderPageHeader'
import {
  getCreateOrderShipmentIdentity,
  type CreateOrderShipmentIdentity,
} from './createOrderShipmentIdentity'
import {
  PlanningRouteLabel,
  TransportOrderDefaultPlanningFields,
} from './TransportOrderDefaultPlanningFields'
import {
  getPlanningRouteSummary,
  planningSourceKind,
  resolvePlanningCityName,
} from '../../utils/transportOrderPlanningForm.helpers'
import { t } from '@/i18n/t'

const REQUIRED_CHECKS = [
  { key: 'pickup', label: 'مدينة الاستلام' },
  { key: 'delivery', label: 'مدينة التسليم' },
] as const

export function CreateTransportOrderFromShipmentPage() {
  const { shipmentId: shipmentIdParam } = useParams()
  const shipmentId = shipmentIdParam ? Number.parseInt(shipmentIdParam, 10) : 0
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canListOrders = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const [submitError, setSubmitError] = useState<string | null>(null)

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
    defaultValues: EMPTY_TRANSPORT_ORDER_PLANNING_FORM,
  })

  const pickupCityId = useWatch({ control, name: 'pickup_city_id' })
  const deliveryCityId = useWatch({ control, name: 'delivery_city_id' })
  const pickupLocationId = useWatch({ control, name: 'pickup_location_id' })
  const deliveryMapsUrl = useWatch({ control, name: 'location_url' }) ?? ''
  const receiverName = useWatch({ control, name: 'receiver_name' }) ?? ''
  const receiverPhone = useWatch({ control, name: 'receiver_phone' }) ?? ''

  useEffect(() => {
    if (!item || !defaults.isReady) return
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
            {seaContainer ? t('متابعة النقل') : t('فتح أمر النقل')}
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

  const pickupReady = (pickupCityId ?? 0) > 0
  const deliveryReady = (deliveryCityId ?? 0) > 0
  const readiness = {
    pickup: pickupReady,
    delivery: deliveryReady,
  }
  const missingRequired = REQUIRED_CHECKS.filter((check) => !readiness[check.key]).map(
    (check) => check.label
  )

  const pickupCityName = resolvePlanningCityName(pickupCityId, defaults.cities, [
    defaults.pickupCityFallback,
  ])
  const deliveryCityName = resolvePlanningCityName(deliveryCityId, defaults.cities, [deliveryFallback])
  const routeSummary = getPlanningRouteSummary(
    pickupReady,
    deliveryReady,
    pickupCityName,
    deliveryCityName
  )

  return (
    <div className="mx-auto max-w-6xl">
      <CreateOrderPageHeader identity={identity} />

      <form onSubmit={handleSubmit(onSubmit)} className="mt-3">
        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,11fr)_minmax(16rem,4fr)]">
          <div className="min-w-0 space-y-3">
            <TransportOrderDefaultPlanningFields
              control={control}
              register={register}
              setValue={setValue}
              errors={errors}
              disabled={isPending}
              cities={defaults.cities}
              pickupCityFallback={defaults.pickupCityFallback}
              pickupLocationFallback={defaults.pickupLocationFallback}
              deliveryCityFallback={deliveryFallback}
              autoFillPickupCityFromLocation
              arrivalPortName={defaults.arrivalPortName}
              pickupDefaultLocationType={0}
              helperText={t('مدينة الاستلام من منفذ الوصول. الموقع اختياري.')}
              sources={{
                pickupCity: planningSourceKind(
                  pickupCityId,
                  defaults.pickupCityId,
                  defaults.pickupCityId > 0,
                  defaults.pickupCitySource === 'delivery'
                    ? 'shipment'
                    : defaults.pickupCitySource ?? 'port'
                ),
                pickupLocation: planningSourceKind(
                  pickupLocationId ?? null,
                  defaults.pickupLocationId,
                  Boolean(defaults.pickupLocationId),
                  'port'
                ),
                deliveryCity: planningSourceKind(
                  deliveryCityId,
                  shipmentDeliveryCityId,
                  shipmentDeliveryCityId > 0,
                  'shipment'
                ),
                deliveryMaps: planningSourceKind(
                  deliveryMapsUrl.trim(),
                  shipmentMaps,
                  Boolean(shipmentMaps),
                  'shipment'
                ),
                receiverName: planningSourceKind(
                  receiverName.trim(),
                  shipmentReceiverName,
                  Boolean(shipmentReceiverName),
                  'shipment'
                ),
                receiverPhone: planningSourceKind(
                  receiverPhone.trim(),
                  shipmentReceiverPhone,
                  Boolean(shipmentReceiverPhone),
                  'shipment'
                ),
              }}
            />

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

function CreateOrderSummarySidebar({
  identity,
  routeSummary,
  readiness,
}: {
  identity: CreateOrderShipmentIdentity
  routeSummary: { complete: boolean; text: string }
  readiness: { pickup: boolean; delivery: boolean }
}) {
  return (
    <aside
      className="min-w-0 overflow-hidden rounded-xl border border-slate-200/70 bg-white px-4 py-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)] lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto"
      aria-label={t('ملخص أمر النقل')}
    >
      <h2 className="text-sm font-semibold text-slate-900">{t('ملخص أمر النقل')}</h2>

      <dl className="mt-3 space-y-2.5 text-sm">
        <SidebarRow
          label={t('المعاملة')}
          value={
            <span dir="ltr" className="font-mono font-semibold [unicode-bidi:isolate]">
              {identity.transactionNumber}
            </span>
          }
        />
        {identity.clientName ? <SidebarRow label={t('العميل')} value={identity.clientName} /> : null}
        {identity.shipmentMode || identity.cargoForm ? (
          <SidebarRow
            label={t('النوع')}
            value={
              <CreateOrderTypeBadges mode={identity.shipmentMode} cargoForm={identity.cargoForm} />
            }
          />
        ) : identity.typeLine ? (
          <SidebarRow label={t('النوع')} value={identity.typeLine} />
        ) : null}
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

      <div className="mt-3 border-t border-slate-100 pt-3">
        <p className="text-xs font-semibold text-slate-600">{t('المسار')}</p>
        <p
          className={cn(
            'mt-1.5',
            routeSummary.complete ? 'text-sm font-medium text-slate-800' : 'text-xs text-slate-400'
          )}
        >
          {routeSummary.complete ? <PlanningRouteLabel value={routeSummary.text} /> : routeSummary.text}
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
        <p className="mt-2 text-[11px] leading-5 text-slate-500">
          {t(
            'إنشاء أمر النقل يفتح مهمة النقل. لا يعني أن جميع الحاويات جاهزة للتشغيل.'
          )}
        </p>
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
    <div className="flex items-start gap-3">
      <dt className="w-[4.75rem] shrink-0 pt-0.5 text-xs leading-5 text-slate-500">{label}</dt>
      <dd className={cn('min-w-0 flex-1 text-sm leading-5 text-slate-800', muted && 'text-slate-500')}>
        {value}
      </dd>
    </div>
  )
}
