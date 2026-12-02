import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Circle,
  ExternalLink,
  Loader2,
  MapPin,
  PencilLine,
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
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportOrderDailyPath } from '../../utils/containerWorkspace.helpers'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import {
  TRANSPORT_EXECUTION_TYPE_OPTIONS,
  TRANSPORT_ORDER_PERMISSIONS,
  TRANSPORT_ORDER_PRIORITY_OPTIONS,
} from '../../constants/transportOrder.constants'
import type {
  CreateTransportOrderFromShipmentPayload,
  TransportExecutionType,
} from '../../types/transportOrder.type'
import { CarrierSelect } from '../shared/CarrierSelect'
import { CreateOrderPageHeader } from './CreateOrderPageHeader'
import { CreateOrderShipmentFiles } from './CreateOrderShipmentFiles'
import { getCreateOrderShipmentIdentity } from './createOrderShipmentIdentity'
import {
  OrderCard as Card,
  OrderSegmented as Segmented,
  ShipmentCargoCard,
  ShipmentContainersCard,
  ShipmentDataCard,
} from './OrderShipmentPanels'
import { nameOf, shipmentPickupLabel } from '../../utils/orderShipmentSummary.helpers'

/**
 * Transport Order creation from a shipment in the work queue.
 *
 * Everything about the route was entered when the shipment was registered,
 * so this page only confirms it: places, receiver and dates are shown
 * read-only and are NOT sent — the backend reads them off the shipment
 * (port / yard pickups keep their saved location). To change them, edit the
 * shipment. The planner only picks the priority, and — for non-container
 * cargo, whose trip takes its execution from the order — who executes it.
 * Sea containers choose company fleet / external carrier per movement.
 */
export function CreateTransportOrderFromShipmentPage() {
  const { shipmentId: shipmentIdParam } = useParams()
  const shipmentId = shipmentIdParam ? Number.parseInt(shipmentIdParam, 10) : 0
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canListOrders = hasPermission(TRANSPORT_ORDER_PERMISSIONS.index)
  const canListCarriers = hasPermission('transport-carriers.index')
  const canEditShipment = hasPermission('transport-shipments.update')

  // null until the planner picks one — the shipment's intake priority is shown and sent.
  const [priorityChoice, setPriority] = useState<number | null>(null)
  const [executionType, setExecutionType] = useState<TransportExecutionType>('company')
  const [carrierId, setCarrierId] = useState<number | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const { data: item, isLoading: isItemLoading, isError, error } = useTransportWorkQueueItem(shipmentId)
  const {
    activeOrder,
    isLoading: isOrderLookupLoading,
    refetch: refetchActiveOrder,
  } = useActiveTransportOrderForShipment(shipmentId, canListOrders && shipmentId > 0)
  const { mutate: createOrder, isPending } = useCreateTransportOrderFromShipment()
  const seaContainer = isSeaContainerCargo(null, null, item)

  if (!shipmentId) {
    return <div className="p-8 text-center text-slate-500">{t('الشحنة غير محددة')}</div>
  }

  if (isItemLoading || (canListOrders && isOrderLookupLoading)) {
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
  const priority = priorityChoice ?? item.priority ?? 0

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

  const delivery = item.delivery
  const pickup = shipmentPickupLabel(item)
  const deliveryPlace = nameOf(delivery.delivery_city) ?? '—'
  const needsCarrier = !seaContainer && executionType === 'external' && !carrierId

  const submit = () => {
    if (needsCarrier) {
      setSubmitError(t('اختر الناقل الخارجي'))
      return
    }
    setSubmitError(null)
    const payload: CreateTransportOrderFromShipmentPayload = {
      shipment_id: shipmentId,
      priority,
      ...(seaContainer
        ? {}
        : {
            execution_type: executionType,
            carrier_id: executionType === 'external' && carrierId ? carrierId : undefined,
          }),
    }
    createOrder(payload, {
      // Containers → the containers screen; anything else → plan its first trip.
      onSuccess: (created) =>
        navigate(
          seaContainer
            ? transportOrderDailyPath(created.id, true)
            : `/transport/orders/${created.id}/trips/create`
        ),
      onError: (err) => {
        const fieldErrors = getValidationErrors(err)
        const firstField = fieldErrors ? Object.values(fieldErrors).flat()[0] : undefined
        setSubmitError(firstField ?? getErrorMessage(err, t('فشل إنشاء أمر النقل')))
        if (axios.isAxiosError(err) && err.response?.status === 409) void refetchActiveOrder()
      },
    })
  }

  const containers = item.cargo.containers ?? []

  return (
    <div className="mx-auto max-w-[96rem] pb-2">
      <CreateOrderPageHeader identity={identity} />

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[19rem_minmax(0,1fr)_21rem]">
        {/* Middle — route and containers */}
        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1 xl:col-start-2">
          <Card
            icon={<MapPin className="h-4 w-4" />}
            title={t('بيانات النقل من الشحنة')}
            description={t('تُستخدم كما سُجّلت عند إنشاء الشحنة.')}
            action={
              canEditShipment ? (
                <Link
                  to={`/transport/shipments/${shipmentId}/edit`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline"
                >
                  <PencilLine className="h-3.5 w-3.5" />
                  {t('تعديل الشحنة')}
                </Link>
              ) : null
            }
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch" data-testid="order-route">
              <Stop
                tone="pickup"
                title={t('الاستلام')}
                place={pickup.place}
                detail={pickup.detail}
                url={delivery.pickup_location_url}
                when={item.expected_departure_at}
                whenLabel={t('المغادرة المتوقعة')}
                testId="order-pickup"
              />
              <div className="hidden items-center justify-center md:flex" aria-hidden>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-50 text-navy-700">
                  <ArrowLeft className="h-4 w-4 ltr:rotate-180" />
                </span>
              </div>
              <Stop
                tone="delivery"
                title={t('التسليم')}
                place={deliveryPlace}
                url={delivery.location_url}
                when={delivery.requested_delivery_at}
                whenLabel={t('موعد التسليم')}
                testId="order-delivery"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-sm">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <UserRound className="h-3.5 w-3.5" />
                {t('المستلم')}
              </span>
              <span className="font-medium text-slate-800">{delivery.recipient_name?.trim() || '—'}</span>
              {delivery.recipient_phone?.trim() ? (
                <span dir="ltr" className="font-mono text-slate-700 [unicode-bidi:isolate]">
                  {delivery.recipient_phone}
                </span>
              ) : null}
            </div>
            {delivery.delivery_notes?.trim() ? (
              <p className="mt-2 rounded-xl bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                <span className="font-semibold">{t('ملاحظات التسليم:')}</span> {delivery.delivery_notes}
              </p>
            ) : null}
          </Card>

          <ShipmentContainersCard item={item} />
        </div>

        {/* Start side — everything registered on the shipment */}
        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-2 xl:col-start-1 xl:row-start-1">
          <ShipmentDataCard item={item} />
          <ShipmentCargoCard item={item} />
        </div>

        {/* End side — the order itself and the files */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-3 xl:row-span-1">
          <Card icon={<Truck className="h-4 w-4" />} title={t('أمر النقل')}>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-slate-800">{t('الأولوية')}</p>
                <Segmented
                  name="priority"
                  options={TRANSPORT_ORDER_PRIORITY_OPTIONS.map((o) => ({ value: String(o.value), label: t(o.label) }))}
                  value={String(priority)}
                  disabled={isPending}
                  tone={(value) => (value === '2' ? 'danger' : value === '1' ? 'warning' : 'default')}
                  onChange={(value) => setPriority(Number(value))}
                />
              </div>

              {seaContainer ? (
                <p className="text-xs text-slate-500">
                  {t('طريقة النقل (أسطول الشركة أو ناقل خارجي) تُحدَّد لكل حاوية عند تجهيز النقل.')}
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">{t('نوع التنفيذ')}</p>
                    <Segmented
                      name="execution_type"
                      options={TRANSPORT_EXECUTION_TYPE_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
                      value={executionType}
                      disabled={isPending}
                      onChange={(value) => {
                        setExecutionType(value as TransportExecutionType)
                        if (value !== 'external') setCarrierId(null)
                      }}
                    />
                  </div>
                  {executionType === 'external' ? (
                    <div className="space-y-1.5">
                      <p className="text-sm font-semibold text-slate-800">
                        {t('الناقل الخارجي')} <span className="text-navy-700">*</span>
                      </p>
                      {canListCarriers ? (
                        <CarrierSelect value={carrierId} onChange={setCarrierId} disabled={isPending} required activeOnly />
                      ) : (
                        <p className="text-xs text-amber-700">{t('لا تملك صلاحية عرض الناقلين.')}</p>
                      )}
                    </div>
                  ) : null}
                </div>
              )}

              {submitError ? (
                <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700" data-testid="create-order-error">
                  {submitError}
                </p>
              ) : null}

              <div className="flex flex-col gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={submit}
                  className="btn-primary w-full"
                  disabled={isPending || needsCarrier}
                  data-testid="create-order-submit"
                >
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {t('إنشاء أمر النقل')}
                </button>
                <Link to="/transport/work-queue" className="btn-secondary w-full">
                  {t('إلغاء')}
                </Link>
              </div>
            </div>
          </Card>

          <CreateOrderShipmentFiles shipmentId={shipmentId} containers={containers} />
        </aside>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Stop({
  tone,
  title,
  place,
  detail,
  url,
  when,
  whenLabel,
  testId,
}: {
  tone: 'pickup' | 'delivery'
  title: string
  place: string
  detail?: string | null
  url?: string | null
  when?: string | null
  whenLabel: string
  testId: string
}) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3" data-testid={testId}>
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        {tone === 'pickup' ? (
          <Circle className="h-3 w-3 fill-navy-700 text-navy-700" />
        ) : (
          <MapPin className="h-3.5 w-3.5 text-navy-700" />
        )}
        {title}
      </span>
      <div>
        <p className="text-sm font-semibold text-navy-900">{place}</p>
        {detail && detail !== place ? <p className="text-xs text-slate-500">{detail}</p> : null}
      </div>
      {url?.trim() ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex max-w-full items-center gap-1 text-xs font-medium text-navy-700 hover:underline"
        >
          <ExternalLink className="h-3 w-3 shrink-0" />
          <span className="truncate">{t('فتح الموقع على الخريطة')}</span>
        </a>
      ) : null}
      <p className={cn('flex items-center gap-1.5 text-xs', when ? 'text-slate-700' : 'text-slate-400')}>
        <CalendarClock className="h-3.5 w-3.5" />
        {whenLabel}: {when ? formatTransportDateTime(when) : '—'}
      </p>
    </div>
  )
}
