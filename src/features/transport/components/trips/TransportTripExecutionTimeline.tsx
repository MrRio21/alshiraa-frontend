import { Check, Circle } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  getExecutableNextStatus,
  getTransportTripStatusLabel,
  getTripTransitionActionLabel,
  isRetiredTripStatus,
  toActiveTripFlowStatus,
  TRANSPORT_TRIP_STATUS_FLOW,
} from '../../constants/transportTrip.constants'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { isPickupPort } from '../../utils/transportTrip.helpers'
import type { TransportTrip, TransportTripStatus } from '../../types/transportTrip.type'

interface TransportTripExecutionTimelineProps {
  trip: TransportTrip
}

const TIMESTAMP_BY_STATUS: Partial<Record<TransportTripStatus, keyof TransportTrip>> = {
  heading_to_pickup: 'actual_start_at',
  in_transit: 'port_exited_at',
  delivered: 'delivered_at',
  completed: 'completed_at',
}

function timestampFor(trip: TransportTrip, status: TransportTripStatus): string | null {
  const key = TIMESTAMP_BY_STATUS[status]
  if (!key) return null
  const value = trip[key]
  return typeof value === 'string' && value ? value : null
}

const EXECUTION_STAMP_ROWS: Array<{
  status: TransportTripStatus
  label: string
}> = [
  { status: 'heading_to_pickup', label: 'البدء الفعلي' },
  { status: 'in_transit', label: 'وقت بدء الشحنة في الطريق / وقت المغادرة الفعلي' },
  { status: 'delivered', label: 'التسليم' },
  { status: 'completed', label: 'اكتمال النقل' },
]

function historicalStampRows(
  trip: TransportTrip
): Array<{ key: string; label: string; value: string }> {
  const pickupArrival = trip.port_arrived_at || trip.actual_arrival_pickup_at
  const rows: Array<{ key: string; label: string; value: string }> = []
  if (pickupArrival) {
    rows.push({ key: 'pickup_arrival', label: 'الوصول لموقع الاستلام', value: pickupArrival })
  }
  if (trip.loaded_at) {
    rows.push({ key: 'loaded_at', label: 'التحميل', value: trip.loaded_at })
  }
  if (trip.arrived_at) {
    rows.push({ key: 'arrived_at', label: 'الوصول لموقع التسليم', value: trip.arrived_at })
  }
  return rows
}

export function TransportTripExecutionTimeline({ trip }: TransportTripExecutionTimelineProps) {
  const pickupIsPort = isPickupPort(trip)
  const flowStatus = toActiveTripFlowStatus(trip.status)
  const currentIndex = flowStatus ? TRANSPORT_TRIP_STATUS_FLOW.indexOf(flowStatus) : -1
  const cancelled = trip.status === 'cancelled'
  const nextStatus = cancelled ? null : getExecutableNextStatus(trip.status)
  const nextIndex = nextStatus ? TRANSPORT_TRIP_STATUS_FLOW.indexOf(nextStatus) : -1
  const historical = isRetiredTripStatus(trip.status)
  const planning =
    !cancelled && (flowStatus === 'planned' || trip.status === 'planned' || trip.status === 'assigned')

  const historicalStamps = historicalStampRows(trip)

  return (
    <section className="card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-slate-800">مسار التنفيذ</h2>
        {cancelled ? (
          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
            الرحلة ملغاة
          </span>
        ) : planning ? (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            مرحلة التخطيط
          </span>
        ) : (
          <span className="rounded-full bg-navy-100 px-2.5 py-0.5 text-xs font-medium text-navy-800">
            الرحلة قيد التنفيذ
          </span>
        )}
      </div>

      {historical ? (
        <p className="mb-3 text-xs text-slate-500">
          حالة تاريخية: {getTransportTripStatusLabel(trip.status, { pickupIsPort })}
        </p>
      ) : null}

      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {TRANSPORT_TRIP_STATUS_FLOW.map((status, index) => {
          const done = !cancelled && currentIndex >= 0 && index < currentIndex
          const current = !cancelled && flowStatus === status
          const upcoming = !cancelled && index === nextIndex
          const stamp = timestampFor(trip, status)
          return (
            <li
              key={status}
              className={cn(
                'flex items-start gap-2 rounded-md border px-3 py-2',
                current && 'border-navy-300 bg-navy-50',
                done && 'border-emerald-100 bg-emerald-50/50',
                upcoming && !current && 'border-navy-100 bg-white',
                !done && !current && !upcoming && 'border-slate-100 bg-white',
                cancelled && 'opacity-60'
              )}
            >
              <span
                className={cn(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                  current && 'bg-navy-700 text-white',
                  done && 'bg-emerald-600 text-white',
                  upcoming && !current && 'bg-navy-100 text-navy-700',
                  !done && !current && !upcoming && 'bg-slate-200 text-slate-500'
                )}
              >
                {done ? <Check className="h-3 w-3" /> : <Circle className="h-2.5 w-2.5" />}
              </span>
              <div className="min-w-0">
                <p
                  className={cn(
                    'text-xs font-medium leading-5',
                    current ? 'text-navy-900' : 'text-slate-800'
                  )}
                >
                  {getTransportTripStatusLabel(status)}
                </p>
                {stamp ? (
                  <p className="mt-0.5 text-[11px] text-slate-500" dir="ltr">
                    {formatTransportDateTime(stamp)}
                  </p>
                ) : current ? (
                  <p className="mt-0.5 text-[11px] text-navy-700">المرحلة الحالية</p>
                ) : upcoming ? (
                  <p className="mt-0.5 text-[11px] text-navy-700">
                    التالي: {getTripTransitionActionLabel(nextStatus!)}
                  </p>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
        {EXECUTION_STAMP_ROWS.map((row) => {
          const stamp = timestampFor(trip, row.status)
          return (
            <div key={row.status}>
              <dt className="text-[11px] text-slate-400">{row.label}</dt>
              <dd className="mt-0.5 text-xs font-medium text-slate-800" dir="ltr">
                {stamp ? formatTransportDateTime(stamp) : '—'}
              </dd>
            </div>
          )
        })}
        {historicalStamps.map((row) => (
          <div key={row.key}>
            <dt className="text-[11px] text-slate-400">{row.label}</dt>
            <dd className="mt-0.5 text-xs font-medium text-slate-800" dir="ltr">
              {formatTransportDateTime(row.value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
