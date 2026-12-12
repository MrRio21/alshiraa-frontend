import type { ReactNode } from 'react'
import { CalendarClock, ExternalLink, MapPin, Package, Truck } from 'lucide-react'
import { CARGO_FORM_LABELS } from '@/features/transport/utils/shipmentLabels'
import type { CargoForm } from '@/features/transport/types/shipment.type'
import { cn } from '@/lib/utils'
import { formatPlanningPointLabel, formatTransportDateTime } from '../../utils/transportOrder.helpers'
import {
  formatDepartureDelay,
  formatVehicleLabel,
  isResourceBusyElsewhere,
  tripContainerLabel,
} from '../../utils/transportTrip.helpers'
import {
  carrierDisplayName,
  formatMovementYardLabel,
  formatSupplierCost,
  getMovementDestinationLabel,
  getMovementExecutionLabel,
  isExternalMovement,
  isEmptyLeg,
  isEmptyReturnDestination,
  isLegacyRentedMovement,
  isYardDestination,
} from '../../utils/transportMovement.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'
import { useCanSeePrices } from '@/hooks/useCanSeePrices'
import { getDateLocale } from '@/i18n/locale'

interface TransportTripExecutionSnapshotProps {
  trip: TransportTrip
  order?: TransportOrder | null
  seaContainer: boolean
  expectedDepartureAt?: string | null
}

function Tech({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn('inline-block font-mono [unicode-bidi:isolate]', className)}>
      {children}
    </span>
  )
}

function Stamp({ value }: { value: string }) {
  return (
    <span dir="ltr" className="tabular-nums [unicode-bidi:isolate]">
      {value}
    </span>
  )
}

function InfoCard({
  title,
  icon,
  children,
  className,
}: {
  title: string
  icon: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('min-w-0 rounded-lg border border-slate-200 bg-white', className)}>
      <h2 className="flex items-center gap-2 border-b border-slate-100 px-3 py-2 text-[12.5px] font-semibold text-slate-700">
        <span className="text-slate-400" aria-hidden>
          {icon}
        </span>
        {title}
      </h2>
      <dl className="divide-y divide-slate-100 px-3">{children}</dl>
    </section>
  )
}

/** One label/value line: label at the start, value at the end. */
function Row({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  if (value == null || value === false || value === '') return null
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <dt className="shrink-0 pt-px text-[12px] text-slate-500">{label}</dt>
      <dd className="min-w-0 text-end">
        <div className="break-words text-[13px] font-semibold leading-5 text-slate-900">{value}</div>
        {hint ? <div className="mt-0.5 text-[11px] leading-4">{hint}</div> : null}
      </dd>
    </div>
  )
}

function Muted({ children }: { children: ReactNode }) {
  return <span className="font-normal text-slate-400">{children}</span>
}

function mapsHref(url?: string | null): string | null {
  const trimmed = url?.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.toString()
  } catch {
    return null
  }
  return null
}

function MapLink({ href }: { href: string | null }) {
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 font-medium text-navy-700 hover:underline"
    >
      <ExternalLink className="h-3 w-3" aria-hidden />
      {t('الموقع على الخريطة')}
    </a>
  )
}

function stampLabel(value?: string | null): string | null {
  if (!value) return null
  const formatted = formatTransportDateTime(value)
  return formatted === '—' ? null : formatted
}

function pointLabel(point?: TransportTrip['pickup']): string | null {
  const label = formatPlanningPointLabel(point)
  return label === '—' ? null : label
}

function meaningfulQty(value: number | string | null | undefined): string | null {
  if (value == null || value === '') return null
  const numeric = typeof value === 'string' ? Number(value) : value
  if (Number.isNaN(numeric) || numeric === 0) return null
  return numeric.toLocaleString(getDateLocale())
}

function cargoFormLabel(form?: string | null): string | null {
  if (!form) return null
  return t(CARGO_FORM_LABELS[form as CargoForm]) ?? null
}

/**
 * Operational facts of the trip grouped into cards:
 * route · execution (who moves it) · cargo · times.
 */
export function TransportTripExecutionSnapshot({
  trip,
  order,
  seaContainer,
  expectedDepartureAt,
}: TransportTripExecutionSnapshotProps) {
  const yard = isYardDestination(trip)
  const external = isExternalMovement(trip)
  const canSeePrices = useCanSeePrices()
  const pickup = pointLabel(trip.pickup ?? order?.pickup)
  const emptyReturn = isEmptyReturnDestination(trip)
  // Where the empty is handed back is not tracked — never the customer's address.
  const delivery = emptyReturn
    ? t('تسليم الفارغ')
    : yard
      ? formatMovementYardLabel(trip) || pointLabel(trip.delivery)
      : pointLabel(trip.delivery ?? order?.delivery)
  const pickupUrl = mapsHref(trip.pickup?.location_url ?? order?.pickup?.location_url)
  const deliveryUrl =
    yard || emptyReturn ? null : mapsHref(trip.delivery?.location_url ?? order?.delivery?.location_url)

  const delay = formatDepartureDelay(trip.departure_delay_minutes)
  const delayClass =
    delay?.tone === 'delayed' ? 'text-red-700' : delay?.tone === 'early' ? 'text-emerald-700' : 'text-slate-600'
  const expected = expectedDepartureAt === undefined ? trip.expected_departure_at : expectedDepartureAt

  const driverName =
    trip.driver?.name_ar?.trim() || trip.driver?.name?.trim() || trip.driver?.driver_code?.trim() || null
  const driverBusy = isResourceBusyElsewhere(trip.driver_availability, trip.id)
  const driverAvailable = trip.driver_availability?.status === 'available' && !driverBusy

  const containers = trip.containers ?? []
  const cargoForm = cargoFormLabel(order?.shipment?.cargo_form ?? trip.transport_order?.shipment?.cargo_form)
  const quantity = meaningfulQty(order?.quantity)
  const weight = meaningfulQty(order?.weight_kg)
  const description = order?.cargo_description?.trim() || null

  const beforeDeparture =
    trip.status === 'planned' || trip.status === 'assigned' || trip.status === 'heading_to_pickup'
  const timeRows = [
    { key: 'planned_start_at', label: t('موعد البدء المخطط'), value: trip.planned_start_at },
    { key: 'actual_start_at', label: t('البدء الفعلي'), value: trip.actual_start_at },
    {
      key: 'pickup_arrival',
      label: t('الوصول لموقع الاستلام'),
      value: trip.port_arrived_at || trip.actual_arrival_pickup_at,
    },
    { key: 'loaded_at', label: t('التحميل'), value: trip.loaded_at },
    { key: 'arrived_at', label: t('الوصول لموقع التسليم'), value: trip.arrived_at },
    { key: 'delivered_at', label: t('التسليم'), value: trip.delivered_at },
    { key: 'completed_at', label: t('اكتمال النقل'), value: trip.completed_at },
    { key: 'expected_return_at', label: t('العودة المتوقعة'), value: trip.expected_return_at },
  ]
    .map((row) => ({ ...row, stamp: stampLabel(row.value) }))
    .filter((row): row is typeof row & { stamp: string } => Boolean(row.stamp))

  const expectedLabel = stampLabel(expected)
  const actualDepartureLabel = stampLabel(trip.port_exited_at)

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2" data-testid="trip-execution-snapshot">
      <InfoCard title={t('المسار')} icon={<MapPin className="h-4 w-4" />}>
        <Row
          label={t('من')}
          value={pickup ?? <Muted>{t('غير محدد')}</Muted>}
          hint={<MapLink href={pickupUrl} />}
        />
        <Row
          label={t('إلى')}
          value={delivery ?? <Muted>{t('غير محدد')}</Muted>}
          hint={<MapLink href={deliveryUrl} />}
        />
        <Row label={t('نوع الوجهة')} value={getMovementDestinationLabel(trip.destination_type)} />
        {canSeePrices ? (
          <Row
            label={t('سعر العميل (من العقد)')}
            value={formatSupplierCost(trip.client_price, trip.currency_code ?? order?.currency_code)}
          />
        ) : null}
        {isEmptyLeg(trip) ? (
          <>
            <Row label={t('نوع الرحلة')} value={t('رحلة فارغ — بعد التسليم للعميل')} />
            {isYardDestination(trip) && trip.empty_yard_reason ? (
              <Row
                label={t('سبب دخول الساحة')}
                value={<span className="whitespace-pre-line">{trip.empty_yard_reason}</span>}
              />
            ) : null}
          </>
        ) : null}
      </InfoCard>

      <InfoCard title={t('التنفيذ')} icon={<Truck className="h-4 w-4" />}>
        <Row
          label={t('طريقة النقل')}
          value={
            isLegacyRentedMovement(trip)
              ? t('نقل مستأجر — سجل سابق')
              : getMovementExecutionLabel(trip.execution_mode ?? trip.execution_type)
          }
        />
        {external ? (
          <>
            <Row label={t('شركة النقل')} value={carrierDisplayName(trip.carrier)} />
            {canSeePrices ? (
              <Row
                label={t('تكلفة الناقل')}
                value={formatSupplierCost(trip.supplier_cost, trip.currency_code ?? order?.currency_code)}
              />
            ) : null}
          </>
        ) : (
          <>
            <Row
              label={t('السائق')}
              value={driverName ?? <span className="text-amber-700">{t('غير معيّن')}</span>}
              hint={
                !trip.driver ? undefined : driverBusy ? (
                  <span className="text-amber-700">{t('مشغول برحلة أخرى')}</span>
                ) : driverAvailable ? (
                  <span className="text-emerald-700">{t('متاح')}</span>
                ) : trip.driver.phone ? (
                  <Tech className="font-sans text-slate-500">{trip.driver.phone}</Tech>
                ) : undefined
              }
            />
            <Row
              label={t('المركبة')}
              value={
                trip.vehicle ? (
                  <Tech>
                    {formatVehicleLabel({
                      vehicle_code: trip.vehicle.vehicle_code,
                      plate_number: trip.vehicle.plate_number,
                    })}
                  </Tech>
                ) : (
                  <span className="text-amber-700">{t('غير معيّنة')}</span>
                )
              }
            />
          </>
        )}
      </InfoCard>

      <InfoCard title={seaContainer ? t('الحاويات') : t('البضاعة')} icon={<Package className="h-4 w-4" />}>
        {seaContainer ? (
          <div className="py-2">
            {containers.length === 0 ? (
              <p className="text-[13px] text-amber-800">{t('لم تُربط حاويات بهذه الرحلة بعد.')}</p>
            ) : (
              <>
                <p className="mb-1.5 text-[12px] text-slate-500">
                  {t('عدد الحاويات')}:{' '}
                  <span className="font-semibold tabular-nums text-slate-900">{containers.length}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {containers.map((container) => (
                    <span
                      key={container.id}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[12.5px] font-semibold text-slate-800"
                    >
                      <Tech>{tripContainerLabel(container)}</Tech>
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : cargoForm || quantity || weight || description ? (
          <>
            <Row label={t('شكل البضاعة')} value={cargoForm} />
            <Row label={t('الكمية')} value={quantity ? <span className="tabular-nums">{quantity}</span> : null} />
            <Row
              label={t('الوزن')}
              value={weight ? <span className="tabular-nums">{`${weight} ${t('كجم')}`}</span> : null}
            />
            <Row label={t('الوصف')} value={description} />
          </>
        ) : (
          <p className="py-2 text-[13px] text-slate-500">{t('بضاعة عامة / جوي / فرط')}</p>
        )}
      </InfoCard>

      <InfoCard title={t('المواعيد')} icon={<CalendarClock className="h-4 w-4" />}>
        <Row
          label={t('موعد المغادرة المتوقع')}
          value={expectedLabel ? <Stamp value={expectedLabel} /> : <Muted>{t('غير محدد')}</Muted>}
          hint={delay ? <span className={delayClass}>{delay.text}</span> : undefined}
        />
        <Row
          label={t('المغادرة الفعلية')}
          value={
            actualDepartureLabel ? (
              <Stamp value={actualDepartureLabel} />
            ) : beforeDeparture ? null : (
              <Muted>{t('غير محدد')}</Muted>
            )
          }
        />
        {timeRows.map((row) => (
          <Row key={row.key} label={row.label} value={<Stamp value={row.stamp} />} />
        ))}
      </InfoCard>
    </div>
  )
}
