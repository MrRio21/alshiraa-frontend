import type { ReactNode } from 'react'
import { CARGO_FORM_LABELS } from '@/features/shipments/utils/shipmentLabels'
import type { CargoForm } from '@/features/shipments/types/shipment.type'
import { cn } from '@/lib/utils'
import {
  formatPlanningLocationName,
  formatTransportCityName,
  formatTransportDateTime,
  formatTransportMoney,
} from '../../utils/transportOrder.helpers'
import {
  formatDepartureDelay,
  formatVehicleLabel,
  isResourceBusyElsewhere,
  tripContainerLabel,
} from '../../utils/transportTrip.helpers'
import { TransportOrderCustomerPriceBlock } from '../orders/EditTransportOrderCustomerPriceDialog'
import type { TransportOrder } from '../../types/transportOrder.type'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'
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

function Fact({
  label,
  value,
  hint,
  className,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  className?: string
}) {
  if (value == null || value === false) return null
  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-[11px] leading-4 text-slate-500">{label}</p>
      <div className="mt-0.5 text-sm font-semibold leading-5 text-slate-900 break-words">{value}</div>
      {hint ? <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{hint}</p> : null}
    </div>
  )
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

function stampLabel(value?: string | null): string | null {
  if (!value) return null
  const formatted = formatTransportDateTime(value)
  return formatted === '—' ? null : formatted
}

function endpointLabel(
  point?: TransportTrip['pickup'],
  fallbackCity?: TransportOrder['pickup_city']
): string | null {
  return (
    formatTransportCityName(point?.city ?? fallbackCity) ||
    formatPlanningLocationName(point?.location) ||
    null
  )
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

export function TransportTripExecutionSnapshot({
  trip,
  order,
  seaContainer,
  expectedDepartureAt,
}: TransportTripExecutionSnapshotProps) {
  const pickup = endpointLabel(trip.pickup ?? order?.pickup, order?.pickup_city)
  const delivery = endpointLabel(trip.delivery ?? order?.delivery, order?.delivery_city)
  const pickupUrl = mapsHref(trip.pickup?.location_url ?? order?.pickup?.location_url)
  const deliveryUrl = mapsHref(trip.delivery?.location_url ?? order?.delivery?.location_url)
  const delay = formatDepartureDelay(trip.departure_delay_minutes)
  const containers = trip.containers ?? []
  const expected =
    expectedDepartureAt === undefined ? trip.expected_departure_at : expectedDepartureAt
  const expectedLabel = stampLabel(expected)
  const actualLabel = stampLabel(trip.port_exited_at)
  const driverName =
    trip.driver?.name_ar?.trim() ||
    trip.driver?.name?.trim() ||
    trip.driver?.driver_code?.trim() ||
    null
  const driverBusy = isResourceBusyElsewhere(trip.driver_availability, trip.id)
  const driverAvailable = trip.driver_availability?.status === 'available' && !driverBusy
  const cargoForm = cargoFormLabel(order?.shipment?.cargo_form ?? trip.transport_order?.shipment?.cargo_form)
  const quantity = meaningfulQty(order?.quantity)
  const weight = meaningfulQty(order?.weight_kg)

  const delayClass =
    delay?.tone === 'delayed'
      ? 'text-red-700'
      : delay?.tone === 'early'
        ? 'text-emerald-700'
        : 'text-slate-700'

  return (
    <section className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3 xl:grid-cols-6">
        <Fact
          label={t('المسار')}
          className="col-span-2 sm:col-span-1 xl:col-span-1"
          value={
            pickup || delivery ? (
              <span className="inline-flex flex-wrap items-center gap-1">
                <span dir="ltr" className="inline-flex items-center gap-1 [unicode-bidi:isolate]">
                  <span>{pickup || t('غير محدد')}</span>
                  <span aria-hidden className="text-slate-400">
                    →
                  </span>
                  <span>{delivery || t('غير محدد')}</span>
                </span>
                {pickupUrl || deliveryUrl ? (
                  <span className="text-[11px] font-medium">
                    {pickupUrl ? (
                      <a href={pickupUrl} target="_blank" rel="noreferrer" className="text-navy-700 hover:underline">
                        
                        {t('استلام')}
                      </a>
                    ) : null}
                    {pickupUrl && deliveryUrl ? <span className="text-slate-300"> · </span> : null}
                    {deliveryUrl ? (
                      <a
                        href={deliveryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-navy-700 hover:underline"
                      >
                        
                        {t('تسليم')}
                      </a>
                    ) : null}
                  </span>
                ) : null}
              </span>
            ) : (
              t('غير محدد')
            )
          }
        />

        <Fact
          label={t('السائق')}
          value={driverName ?? t('غير معيّن')}
          hint={
            !trip.driver
              ? undefined
              : driverBusy
                ? <span className="text-amber-700">{t('مشغول برحلة أخرى')}</span>
                : driverAvailable
                  ? <span className="text-emerald-700">{t('متاح')}</span>
                  : trip.driver.phone
                    ? <Tech className="font-sans text-[11px] text-slate-500">{trip.driver.phone}</Tech>
                    : undefined
          }
        />

        <Fact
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
              t('غير معيّنة')
            )
          }
        />

        <Fact
          label={seaContainer ? t('الحاوية') : t('البضاعة')}
          value={
            seaContainer ? (
              containers.length === 0 ? (
                <span className="text-amber-800">{t('بدون حاويات')}</span>
              ) : containers.length === 1 ? (
                <Tech className="text-[15px] tracking-wide">{tripContainerLabel(containers[0])}</Tech>
              ) : (
                <span className="flex flex-wrap gap-1">
                  {containers.map((container) => (
                    <span
                      key={container.id}
                      className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold"
                    >
                      <Tech>{tripContainerLabel(container)}</Tech>
                    </span>
                  ))}
                </span>
              )
            ) : (
              [cargoForm, quantity, weight ? `${weight} كجم` : null].filter(Boolean).join(' · ') ||
              t('بضاعة عامة / جوي / فرط')
            )
          }
        />

        <Fact
          label={t('موعد المغادرة المتوقع')}
          value={
            expectedLabel ? (
              <span dir="ltr" className="[unicode-bidi:isolate]">
                {expectedLabel}
              </span>
            ) : (
              t('غير محدد')
            )
          }
          hint={delay ? <span className={delayClass}>{delay.text}</span> : undefined}
        />

        <Fact
          label={t('المغادرة الفعلية')}
          value={
            actualLabel ? (
              <span dir="ltr" className="[unicode-bidi:isolate]">
                {actualLabel}
              </span>
            ) : trip.status === 'planned' || trip.status === 'assigned' || trip.status === 'heading_to_pickup' ? (
              null
            ) : (
              t('غير محدد')
            )
          }
        />

        {order ? (
          <Fact
            label={t('سعر العميل')}
            value={<TransportOrderCustomerPriceBlock order={order} />}
            hint={
              order.contract_minimum_price != null && order.contract_minimum_price !== ''
                ? `الحد الأدنى: ${formatTransportMoney(order.contract_minimum_price, order.currency_code)}`
                : undefined
            }
          />
        ) : null}
      </div>
    </section>
  )
}
