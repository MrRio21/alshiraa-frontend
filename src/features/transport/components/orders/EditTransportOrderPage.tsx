import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ChevronLeft, Info, Loader2, MapPin, Truck } from 'lucide-react'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { useTransportOrder, useUpdateTransportOrder } from '../../hooks/useTransportOrders'
import { useTransportWorkQueueItem } from '../../hooks/useTransportWorkQueue'
import {
  transportOrderToPlanningForm,
  updateTransportOrderPlanningFormToPayload,
  updateTransportOrderPlanningSchema,
  type UpdateTransportOrderPlanningFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  canEditTransportOrderDefaults,
  formatPlanningLocationName,
  formatTransportCityName,
} from '../../utils/transportOrder.helpers'
import {
  transportContainerWorkspacePath,
  transportOrderDetailsPath,
} from '../../utils/containerWorkspace.helpers'
import { nameOf, shipmentPickupLabel } from '../../utils/orderShipmentSummary.helpers'
import {
  TRANSPORT_ORDER_PERMISSIONS,
  TRANSPORT_ORDER_PRIORITY_OPTIONS,
} from '../../constants/transportOrder.constants'
import { TransportOrderDefaultPlanningFields } from './TransportOrderDefaultPlanningFields'
import { TransportOrderStatusBadge } from './TransportOrderStatusBadge'
import { CreateOrderShipmentFiles } from './CreateOrderShipmentFiles'
import {
  OrderCard,
  OrderSegmented,
  ShipmentCargoCard,
  ShipmentContainersCard,
  ShipmentDataCard,
} from './OrderShipmentPanels'
import type { TransportOrder } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

const FORM_ID = 'edit-transport-order-form'

function cityFallback(orderCity?: TransportOrder['pickup_city']): { id: number; name: string } | null {
  if (!orderCity?.id) return null
  return {
    id: orderCity.id,
    name: formatTransportCityName(orderCity) ?? `مدينة #${orderCity.id}`,
  }
}

function locationFallback(
  point?: TransportOrder['pickup']
): { id: number; name: string } | null {
  const location = point?.location
  if (!location?.id) return null
  return {
    id: location.id,
    name: formatPlanningLocationName(location) ?? `موقع #${location.id}`,
  }
}

/** The backend applies priority only before execution starts (draft / ready). */
function canEditPriority(status: string): boolean {
  return status === 'draft' || status === 'ready'
}

/**
 * Edit a transport order's default planning data, laid out like the create
 * page: the shipment's registered data and files around it, the editable
 * defaults in the middle. Editing the shipment does not reach an existing
 * order, so corrections to the order's route are made here.
 */
export function EditTransportOrderPage() {
  const { id } = useParams()
  const orderId = id ? Number.parseInt(id, 10) : 0
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canUpdate = hasPermission(TRANSPORT_ORDER_PERMISSIONS.update)
  const canShowWorkItem = hasPermission('transport-work-queue.show')
  const fromWorkspace = searchParams.get('from') === 'workspace'
  const { data: order, isLoading, isError } = useTransportOrder(orderId)
  const { data: item } = useTransportWorkQueueItem(
    canShowWorkItem ? order?.shipment_id ?? undefined : undefined
  )
  const { mutate, isPending } = useUpdateTransportOrder()
  const [priorityOverride, setPriority] = useState<number | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    setValue,
    formState: { errors },
  } = useForm<UpdateTransportOrderPlanningFormInput>({
    resolver: zodResolver(updateTransportOrderPlanningSchema),
    defaultValues: transportOrderToPlanningForm(
      order ??
        ({
          pickup_place_id: 0,
          delivery_place_id: 0,
        } as TransportOrder)
    ),
  })

  useEffect(() => {
    if (!order) return
    reset(transportOrderToPlanningForm(order))
  }, [order, reset])

  const backTo = fromWorkspace
    ? transportContainerWorkspacePath(orderId)
    : transportOrderDetailsPath(orderId)

  if (!orderId) {
    return <div className="p-8 text-center text-slate-500">{t('أمر النقل غير محدد')}</div>
  }

  if (isLoading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isError || !order) {
    return (
      <div className="flex h-80 flex-col items-center justify-center gap-3">
        <AlertCircle className="h-10 w-10 text-red-500" />
        <p className="font-medium text-slate-800">{t('أمر النقل غير موجود')}</p>
        <Link to="/transport/orders" className="btn-primary btn-sm">
          {t('العودة إلى أوامر النقل')}
        </Link>
      </div>
    )
  }

  if (!canUpdate || !canEditTransportOrderDefaults(order.status)) {
    return (
      <div className="mx-auto max-w-xl space-y-3">
        <h1 className="text-lg font-bold text-slate-800">{t('تعديل بيانات النقل الافتراضية')}</h1>
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {t('لا يمكن تعديل بيانات النقل الافتراضية بعد اكتمال الأمر أو إلغائه.')}
        </p>
        <Link to={backTo} className="btn-secondary btn-sm">
          {t('العودة')}
        </Link>
      </div>
    )
  }

  const priorityEditable = canEditPriority(order.status)
  const priority = priorityOverride ?? order.priority ?? 0
  const priorityLabel = t(
    TRANSPORT_ORDER_PRIORITY_OPTIONS.find((option) => option.value === priority)?.label ?? 'عادي'
  )
  const transactionNumber =
    item?.transaction_number?.trim() || order.shipment?.transaction_number?.trim() || null
  const shipmentPickup = item ? shipmentPickupLabel(item) : null
  const shipmentDelivery = item ? nameOf(item.delivery.delivery_city) ?? '—' : null

  const onSubmit = (data: UpdateTransportOrderPlanningFormInput) => {
    setSubmitError(null)
    mutate(
      {
        id: order.id,
        data: {
          ...updateTransportOrderPlanningFormToPayload(data),
          ...(priorityEditable && priorityOverride != null ? { priority: priorityOverride } : {}),
        },
      },
      {
        onSuccess: () => navigate(backTo),
        onError: (error) => {
          const fieldErrors = getValidationErrors(error)
          if (fieldErrors) applyServerValidationErrors(fieldErrors, setError)
          setSubmitError(getErrorMessage(error, t('فشل حفظ أمر النقل')))
        },
      }
    )
  }

  return (
    <div className="mx-auto max-w-[96rem] pb-2">
      <header className="rounded-xl border border-slate-200/70 bg-white px-4 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
        <nav className="flex flex-wrap items-center gap-1 text-[11px] text-slate-500" aria-label={t('مسار الصفحة')}>
          <Link to="/transport/orders" className="hover:text-navy-700">
            {t('أوامر النقل')}
          </Link>
          <ChevronLeft className="h-3 w-3 ltr:rotate-180" />
          <Link to={transportOrderDetailsPath(order.id)} className="hover:text-navy-700">
            {t('تفاصيل أمر النقل')}
          </Link>
          <ChevronLeft className="h-3 w-3 ltr:rotate-180" />
          <span className="text-slate-600">{t('تعديل')}</span>
        </nav>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="font-mono text-xl font-bold tracking-wide text-slate-900">
            <span dir="ltr" className="[unicode-bidi:isolate]">
              {transactionNumber || order.order_number}
            </span>
          </h1>
          <TransportOrderStatusBadge status={order.status} label={order.status_label} />
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          {t('تعديل بيانات النقل الافتراضية')} · {t('أمر النقل')}{' '}
          <span dir="ltr" className="font-mono font-medium text-slate-700 [unicode-bidi:isolate]">
            {order.order_number}
          </span>
        </p>
      </header>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[19rem_minmax(0,1fr)_21rem]">
        {/* Middle — the editable defaults */}
        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1 xl:col-start-2">
          <OrderCard
            icon={<MapPin className="h-4 w-4" />}
            title={t('بيانات النقل الافتراضية')}
            description={t(
              'تُستخدم للحاويات التي لم يبدأ تشغيلها. الحاويات المعدّلة بشكل مستقل أو التي بدأ نقلها لا تتأثر.'
            )}
          >
            {shipmentPickup ? (
              <p
                className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-navy-50/70 px-3 py-2 text-xs text-navy-800"
                data-testid="edit-order-shipment-route"
              >
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span className="text-slate-500">{t('المسجّل في الشحنة:')}</span>
                <span className="font-semibold">{shipmentPickup.place}</span>
                <span className="text-slate-400">←</span>
                <span className="font-semibold">{shipmentDelivery}</span>
              </p>
            ) : null}
            <form id={FORM_ID} onSubmit={handleSubmit(onSubmit)}>
              <TransportOrderDefaultPlanningFields
                control={control}
                register={register}
                setValue={setValue}
                errors={errors}
                disabled={isPending}
                pickupCityFallback={cityFallback(order.pickup?.city ?? order.pickup_city)}
                pickupLocationFallback={locationFallback(order.pickup)}
                deliveryCityFallback={cityFallback(order.delivery?.city ?? order.delivery_city)}
                deliveryLocationFallback={locationFallback(order.delivery)}
              />
            </form>
          </OrderCard>

          {item ? <ShipmentContainersCard item={item} /> : null}
        </div>

        {/* Start side — the shipment as registered */}
        {item ? (
          <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-2 xl:col-start-1 xl:row-start-1">
            <ShipmentDataCard item={item} />
            <ShipmentCargoCard item={item} />
          </div>
        ) : null}

        {/* End side — the order, save, files */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:col-start-3 xl:row-span-1">
          <OrderCard icon={<Truck className="h-4 w-4" />} title={t('أمر النقل')}>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-slate-800">{t('الأولوية')}</p>
                {priorityEditable ? (
                  <OrderSegmented
                    name="priority"
                    options={TRANSPORT_ORDER_PRIORITY_OPTIONS.map((o) => ({ value: String(o.value), label: t(o.label) }))}
                    value={String(priority)}
                    disabled={isPending}
                    tone={(value) => (value === '2' ? 'danger' : value === '1' ? 'warning' : 'default')}
                    onChange={(value) => setPriority(Number(value))}
                  />
                ) : (
                  <p className="text-sm text-slate-700" data-testid="edit-order-priority-readonly">
                    {priorityLabel}
                    <span className="block text-[11px] text-slate-400">{t('لا تتغير الأولوية بعد بدء التنفيذ.')}</span>
                  </p>
                )}
              </div>

              {submitError ? (
                <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700" data-testid="edit-order-error">
                  {submitError}
                </p>
              ) : null}

              <div className="flex flex-col gap-2 border-t border-slate-100 pt-4">
                <button
                  type="submit"
                  form={FORM_ID}
                  className="btn-primary w-full"
                  disabled={isPending}
                  data-testid="edit-order-submit"
                >
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {t('حفظ التعديلات')}
                </button>
                <Link to={backTo} className="btn-secondary w-full">
                  {t('إلغاء')}
                </Link>
              </div>
            </div>
          </OrderCard>

          {order.shipment_id ? (
            <CreateOrderShipmentFiles shipmentId={order.shipment_id} containers={item?.cargo.containers ?? []} />
          ) : null}
        </aside>
      </div>
    </div>
  )
}
