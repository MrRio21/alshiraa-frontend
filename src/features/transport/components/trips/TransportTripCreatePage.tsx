import { DateInput } from '@/components/ui/date-input'
import { useCallback, useEffect, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  CalendarClock,
  Check,
  ChevronLeft,
  Circle,
  ClipboardList,
  Loader2,
  MapPin,
  Package,
  Route,
  StickyNote,
  Truck,
  UserRound,
} from 'lucide-react'
import { useForm, Controller, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { useShipment } from '@/features/transport/hooks/useShipments'
import { t } from '@/i18n/t'
import { TransportOrderSelect } from '../shared/TransportOrderSelect'
import { TransportTripFleetAssignment } from './TransportTripFleetAssignment'
import { createTransportTripSchema, type CreateTransportTripFormInput } from '../../schemas/transportTrip.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  formatPlanningLocationName,
  formatTransportCityName,
  formatTransportDateTime,
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from '../../utils/transportOrder.helpers'
import { isSeaContainerCargo } from '../../utils/transportTrip.helpers'
import { transportContainerWorkspacePath } from '../../utils/containerWorkspace.helpers'
import { useCreateTransportTrip } from '../../hooks/useTransportTrips'
import { useTransportOrder } from '../../hooks/useTransportOrders'
import { getTransportOrderPriorityLabel } from '../../constants/transportOrder.constants'
import type { TransportOrder, TransportOrderPlanningPoint } from '../../types/transportOrder.type'

function pointLabel(point: TransportOrderPlanningPoint | null | undefined, fallbackCity: TransportOrder['pickup_city']) {
  const location = point?.location ? formatPlanningLocationName(point.location) : null
  const city = formatTransportCityName(point?.city ?? fallbackCity)
  return { title: location || city || '—', subtitle: location && city ? city : null }
}

function formatNumber(value: number | string | null | undefined): string | null {
  if (value == null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number.toLocaleString('en-US', { maximumFractionDigits: 3 }) : String(value)
}

export function TransportTripCreatePage() {
  const navigate = useNavigate()
  const { orderId: orderIdParam } = useParams()
  const [searchParams] = useSearchParams()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const presetOrderId = orderIdParam
    ? Number.parseInt(orderIdParam, 10)
    : searchParams.get('orderId')
      ? Number.parseInt(searchParams.get('orderId')!, 10)
      : undefined

  const { mutate, isPending, error: submitError } = useCreateTransportTrip()
  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    getValues,
    formState: { errors },
  } = useForm<CreateTransportTripFormInput>({
    resolver: zodResolver(createTransportTripSchema),
    defaultValues: {
      transport_order_id: presetOrderId && presetOrderId > 0 ? presetOrderId : 0,
      planned_start_at: null,
      notes: null,
      driver_id: null,
      vehicle_id: null,
      container_ids: [],
    },
  })

  const selectedOrderId = useWatch({ control, name: 'transport_order_id' })
  const driverId = useWatch({ control, name: 'driver_id' }) ?? null
  const vehicleId = useWatch({ control, name: 'vehicle_id' }) ?? null
  const plannedStart = useWatch({ control, name: 'planned_start_at' })

  const { data: order, isLoading: isOrderLoading } = useTransportOrder(
    selectedOrderId && selectedOrderId > 0 ? selectedOrderId : undefined
  )
  const canShowShipment = hasPermission('shipments.show')
  const { data: shipment, isLoading: isShipmentLoading } = useShipment(
    canShowShipment ? order?.shipment_id ?? undefined : undefined
  )
  const seaContainer = isSeaContainerCargo(shipment, order ?? null)

  // Start from the pickup time the order asked for (still editable).
  useEffect(() => {
    if (order?.required_pickup_at && !getValues('planned_start_at')) {
      setValue('planned_start_at', toDatetimeLocalValue(order.required_pickup_at))
    }
  }, [order?.id, order?.required_pickup_at, getValues, setValue])

  const handleDriverChange = useCallback((id: number | null) => setValue('driver_id', id), [setValue])
  const handleVehicleChange = useCallback((id: number | null) => setValue('vehicle_id', id), [setValue])

  const onSubmit = (data: CreateTransportTripFormInput) => {
    mutate(
      {
        transport_order_id: data.transport_order_id,
        planned_start_at: data.planned_start_at ? fromDatetimeLocalValue(data.planned_start_at) : null,
        notes: data.notes ?? null,
        driver_id: data.driver_id ?? null,
        vehicle_id: data.vehicle_id ?? null,
      },
      {
        onSuccess: (created) => navigate(`/transport/trips/${created.id}`),
        onError: (error) => {
          const validationErrors = getValidationErrors(error)
          if (validationErrors) applyServerValidationErrors(validationErrors, setError)
        },
      }
    )
  }

  const cancelTo = presetOrderId ? `/transport/orders/${presetOrderId}` : '/transport/trips'

  if (
    (selectedOrderId > 0 && isOrderLoading) ||
    (order && canShowShipment && isShipmentLoading && !order.shipment?.shipment_mode && !order.shipment?.cargo_form)
  ) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-navy-700" />
      </div>
    )
  }

  // Sea containers run per container on the containers screen.
  if (order && seaContainer) {
    return <Navigate to={transportContainerWorkspacePath(order.id)} replace />
  }

  const checks = [
    { label: t('أمر النقل'), done: selectedOrderId > 0 },
    { label: t('السائق'), done: Boolean(driverId) },
    { label: t('المركبة'), done: Boolean(vehicleId) },
    { label: t('موعد البدء'), done: Boolean(plannedStart) },
  ]
  const ready = checks.every((check) => check.done)
  const generalError =
    submitError && !getValidationErrors(submitError) ? getErrorMessage(submitError, t('تعذر إنشاء الرحلة')) : null

  return (
    <div className="mx-auto max-w-6xl animate-slide-up">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500" aria-label={t('مسار الصفحة')}>
          {presetOrderId ? (
            <Link to={`/transport/orders/${presetOrderId}`} className="hover:text-navy-700">
              {t('أمر النقل')}
            </Link>
          ) : (
            <Link to="/transport/trips" className="hover:text-navy-700">
              {t('الرحلات')}
            </Link>
          )}
          <ChevronLeft className="h-3.5 w-3.5 ltr:rotate-180" />
          <span className="text-slate-700">{t('رحلة جديدة')}</span>
        </nav>

        {order ? (
          <OrderHero order={order} transactionNumber={shipment?.transaction_number ?? order.shipment?.transaction_number} />
        ) : (
          <header className="rounded-2xl bg-brand-navy px-5 py-6 text-white shadow-navy">
            <h1 className="text-xl font-bold">{t('رحلة جديدة')}</h1>
            <p className="mt-1 text-sm text-brand-silver">{t('اختر أمر النقل أولاً، ثم السائق والمركبة والموعد.')}</p>
          </header>
        )}

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0 space-y-4">
            {!presetOrderId ? (
              <StepCard number={1} icon={<ClipboardList className="h-4 w-4" />} title={t('أمر النقل')} done={selectedOrderId > 0}>
                <Controller
                  name="transport_order_id"
                  control={control}
                  render={({ field }) => (
                    <TransportOrderSelect value={field.value || null} onChange={(id) => field.onChange(id ?? 0)} />
                  )}
                />
                {errors.transport_order_id ? (
                  <p className="mt-2 text-sm text-red-600">{errors.transport_order_id.message}</p>
                ) : null}
                <p className="mt-2 text-xs text-slate-500">
                  {t('شحنات الحاويات البحرية تُشغَّل من')}{' '}
                  <Link to="/transport/work-queue" className="font-medium text-navy-700 hover:underline">
                    {t('شاشة تشغيل الحاويات')}
                  </Link>
                  .
                </p>
              </StepCard>
            ) : null}

            <StepCard
              number={presetOrderId ? 1 : 2}
              icon={<Truck className="h-4 w-4" />}
              title={t('السائق والمركبة')}
              done={Boolean(driverId && vehicleId)}
            >
              <TransportTripFleetAssignment
                driverId={driverId}
                vehicleId={vehicleId}
                onDriverChange={handleDriverChange}
                onVehicleChange={handleVehicleChange}
                standalone
                dense
              />
            </StepCard>

            <StepCard
              number={presetOrderId ? 2 : 3}
              icon={<CalendarClock className="h-4 w-4" />}
              title={t('الموعد والملاحظات')}
              done={Boolean(plannedStart)}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-800" htmlFor="planned_start_at">
                    {t('موعد بدء الرحلة')}
                  </label>
                  <DateInput
                    id="planned_start_at"
                    type="datetime-local"
                    className="input h-10 w-full"
                    {...register('planned_start_at')}
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <QuickChip onClick={() => setValue('planned_start_at', toDatetimeLocalValue(new Date().toISOString()))}>
                      {t('الآن')}
                    </QuickChip>
                    {order?.required_pickup_at ? (
                      <QuickChip onClick={() => setValue('planned_start_at', toDatetimeLocalValue(order.required_pickup_at))}>
                        {t('موعد الاستلام المطلوب')}
                      </QuickChip>
                    ) : null}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-sm text-slate-600" htmlFor="trip_notes">
                    <StickyNote className="h-3.5 w-3.5" />
                    {t('ملاحظات للرحلة')}
                    <span className="text-[11px] text-slate-400">{t('اختياري')}</span>
                  </label>
                  <textarea
                    id="trip_notes"
                    rows={3}
                    className="input w-full"
                    placeholder={order?.instructions ? order.instructions : t('مثال: الاتصال بالمستلم قبل الوصول')}
                    {...register('notes')}
                  />
                </div>
              </div>
            </StepCard>

            {generalError ? (
              <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{generalError}</p>
            ) : null}
          </div>

          <aside className="space-y-3 lg:sticky lg:top-20">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
              <h2 className="text-sm font-semibold text-slate-900">{t('جاهزية الرحلة')}</h2>
              <ul className="mt-3 space-y-2">
                {checks.map((check) => (
                  <li key={check.label} className="flex items-center gap-2 text-sm">
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full',
                        check.done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-300'
                      )}
                    >
                      {check.done ? <Check className="h-3 w-3" /> : <Circle className="h-2 w-2 fill-current" />}
                    </span>
                    <span className={check.done ? 'text-slate-800' : 'text-slate-400'}>{check.label}</span>
                  </li>
                ))}
              </ul>
              <p className={cn('mt-3 rounded-lg px-3 py-2 text-xs', ready ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-500')}>
                {ready
                  ? t('كل شيء جاهز — أنشئ الرحلة.')
                  : t('يمكن إنشاء الرحلة الآن واستكمال الناقص لاحقاً من صفحة الرحلة.')}
              </p>

              <button type="submit" disabled={isPending} className="btn-primary mt-4 w-full justify-center">
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Route className="h-4 w-4" />}
                {t('إنشاء الرحلة')}
              </button>
              <Link to={cancelTo} className="btn-secondary mt-2 w-full justify-center">
                {t('إلغاء')}
              </Link>
            </div>
          </aside>
        </div>
      </form>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function OrderHero({ order, transactionNumber }: { order: TransportOrder; transactionNumber?: string | null }) {
  const pickup = pointLabel(order.pickup, order.pickup_city)
  const delivery = pointLabel(order.delivery, order.delivery_city)
  const quantity = formatNumber(order.quantity)
  const weight = formatNumber(order.weight_kg)
  const cargo = [order.cargo_description, quantity ? `${quantity} ${t('طرد')}` : null, weight ? `${weight} ${t('كجم')}` : null]
    .filter(Boolean)
    .join(' · ')
  const priority = order.priority ?? 0

  return (
    <header className="overflow-hidden rounded-2xl bg-brand-navy text-white shadow-navy">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div>
          <p className="text-xs text-brand-silver">{t('رحلة جديدة لأمر النقل')}</p>
          <h1 className="mt-0.5 font-mono text-2xl font-bold tracking-tight">
            <span dir="ltr" className="[unicode-bidi:isolate]">
              {transactionNumber || order.order_number}
            </span>
          </h1>
          <p className="mt-1 text-sm text-brand-silver">
            {order.client?.name_ar ?? order.client?.name ?? '—'}
            {transactionNumber ? (
              <>
                {' · '}
                <span dir="ltr" className="font-mono [unicode-bidi:isolate]">
                  {order.order_number}
                </span>
              </>
            ) : null}
          </p>
        </div>
        {priority > 0 ? (
          <span
            className={cn(
              'rounded-full px-3 py-1 text-xs font-semibold',
              priority >= 2 ? 'bg-red-500/20 text-red-100 ring-1 ring-red-300/40' : 'bg-amber-400/20 text-amber-100 ring-1 ring-amber-300/40'
            )}
          >
            {t('أولوية')}: {getTransportOrderPriorityLabel(priority)}
          </span>
        ) : null}
      </div>

      {/* Route */}
      <div className="mx-5 mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl bg-white/[0.06] px-4 py-3 ring-1 ring-white/10">
        <RoutePoint
          icon={<Circle className="h-3 w-3 fill-white text-white" />}
          label={t('الاستلام')}
          title={pickup.title}
          subtitle={pickup.subtitle}
          time={order.required_pickup_at}
        />
        <div className="flex items-center gap-1 text-brand-silver" aria-hidden>
          <span className="h-px w-6 bg-white/25 sm:w-16" />
          <Truck className="h-4 w-4 rtl:-scale-x-100" />
          <span className="h-px w-6 bg-white/25 sm:w-16" />
        </div>
        <RoutePoint
          icon={<MapPin className="h-3.5 w-3.5 text-white" />}
          label={t('التسليم')}
          title={delivery.title}
          subtitle={delivery.subtitle}
          time={order.required_delivery_at}
          alignEnd
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 px-5 py-3 text-sm">
        <Fact icon={<Package className="h-4 w-4" />} label={t('البضاعة')} value={cargo || '—'} />
        <Fact
          icon={<UserRound className="h-4 w-4" />}
          label={t('المستلم')}
          value={[order.receiver_name, order.receiver_phone].filter(Boolean).join(' · ') || '—'}
        />
      </div>
    </header>
  )
}

function RoutePoint({
  icon,
  label,
  title,
  subtitle,
  time,
  alignEnd,
}: {
  icon: ReactNode
  label: string
  title: string
  subtitle: string | null
  time?: string | null
  alignEnd?: boolean
}) {
  return (
    <div className={cn('min-w-0', alignEnd && 'text-end')}>
      <p className={cn('flex items-center gap-1.5 text-[11px] text-brand-silver', alignEnd && 'justify-end')}>
        {icon}
        {label}
      </p>
      <p className="mt-1 truncate text-base font-semibold">{title}</p>
      {subtitle ? <p className="truncate text-xs text-brand-silver">{subtitle}</p> : null}
      {time ? <p className="mt-0.5 text-xs text-white/80">{formatTransportDateTime(time)}</p> : null}
    </div>
  )
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <p className="flex min-w-0 items-center gap-2">
      <span className="text-brand-silver">{icon}</span>
      <span className="text-brand-silver">{label}:</span>
      <span className="truncate font-medium text-white">{value}</span>
    </p>
  )
}

function StepCard({
  number,
  icon,
  title,
  done,
  children,
}: {
  number: number
  icon: ReactNode
  title: string
  done: boolean
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
            done ? 'bg-emerald-500 text-white' : 'bg-navy-50 text-navy-700'
          )}
        >
          {done ? <Check className="h-4 w-4" /> : number}
        </span>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <span className="text-slate-400">{icon}</span>
          {title}
        </h2>
      </header>
      <div className="p-4">{children}</div>
    </section>
  )
}

function QuickChip({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 transition-colors hover:border-navy-200 hover:bg-navy-50 hover:text-navy-800"
    >
      {children}
    </button>
  )
}
