import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  getTransportTripStatusLabel,
  isRetiredTripStatus,
  toActiveTripFlowStatus,
  TRANSPORT_TRIP_STATUS_FLOW,
} from '../../constants/transportTrip.constants'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { isPickupPort } from '../../utils/transportTrip.helpers'
import { isEmptyReturnDestination, isYardDestination } from '../../utils/transportMovement.helpers'
import type { TransportTrip, TransportTripStatus } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface TransportTripExecutionTimelineProps {
  trip: TransportTrip
}

const TIMESTAMP_BY_STATUS: Partial<Record<TransportTripStatus, keyof TransportTrip>> = {
  heading_to_pickup: 'actual_start_at',
  in_transit: 'port_exited_at',
  at_yard: 'arrived_at',
  delivered: 'delivered_at',
  completed: 'completed_at',
}

function timestampFor(trip: TransportTrip, status: TransportTripStatus): string | null {
  const key = TIMESTAMP_BY_STATUS[status]
  if (!key) return null
  const value = trip[key]
  return typeof value === 'string' && value ? value : null
}

function stampLabel(value: string | null): string | null {
  if (!value) return null
  const formatted = formatTransportDateTime(value)
  return formatted === '—' ? null : formatted
}

export function TransportTripExecutionTimeline({ trip }: TransportTripExecutionTimelineProps) {
  const pickupIsPort = isPickupPort(trip)
  // A yard leg is heading to pickup → at the yard → completed: no in-transit
  // step, and it ends at the yard, never at the customer.
  const yardLeg = isYardDestination(trip)
  // Handing an empty back: no customer-delivery step.
  const flow: TransportTripStatus[] = yardLeg
    ? ['planned', 'heading_to_pickup', 'at_yard', 'completed']
    : isEmptyReturnDestination(trip)
      ? ['planned', 'heading_to_pickup', 'in_transit', 'completed']
      : TRANSPORT_TRIP_STATUS_FLOW
  const activeStatus = toActiveTripFlowStatus(trip.status)
  // Older yard legs may sit in in_transit: show them on the heading step.
  const flowStatus = yardLeg && activeStatus === 'in_transit' ? 'heading_to_pickup' : activeStatus
  const currentIndex = flowStatus ? flow.indexOf(flowStatus) : -1
  const cancelled = trip.status === 'cancelled'
  const historical = isRetiredTripStatus(trip.status)

  return (
    <section className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-medium text-slate-500">{t('مسار التنفيذ')}</h2>
        {historical ? (
          <p className="text-[11px] text-slate-500">
            
            {t('حالة تاريخية:')} {getTransportTripStatusLabel(trip.status, { pickupIsPort })}
          </p>
        ) : null}
      </div>

      <ol className="flex flex-col gap-2 lg:flex-row lg:items-start lg:gap-0">
        {flow.map((status, index) => {
          const done = !cancelled && currentIndex >= 0 && index < currentIndex
          const current = !cancelled && flowStatus === status
          const upcoming = !cancelled && currentIndex >= 0 && index > currentIndex
          const stamp = stampLabel(timestampFor(trip, status))
          const last = index === flow.length - 1

          return (
            <li key={status} className="flex min-w-0 lg:flex-1 lg:flex-col lg:items-center">
              <div className="flex items-center lg:w-full">
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                    current && 'bg-navy-700 text-white ring-2 ring-navy-200',
                    done && 'bg-emerald-600 text-white',
                    upcoming && 'bg-slate-200 text-slate-500',
                    cancelled && 'bg-slate-200 text-slate-400'
                  )}
                >
                  {done ? <Check className="h-3 w-3" /> : index + 1}
                </span>
                {!last && (
                  <span
                    className={cn(
                      'mx-2 h-px flex-1 lg:mx-0 lg:ms-2',
                      done ? 'bg-emerald-300' : 'bg-slate-200',
                      'hidden lg:block'
                    )}
                    aria-hidden
                  />
                )}
              </div>
              <div className="ms-2 min-w-0 lg:ms-0 lg:mt-1.5 lg:w-full lg:px-1 lg:text-center">
                <p
                  className={cn(
                    'text-[11px] font-medium leading-4',
                    current ? 'text-navy-900' : done ? 'text-slate-700' : 'text-slate-500'
                  )}
                >
                  {getTransportTripStatusLabel(status)}
                </p>
                {stamp ? (
                  <p className="mt-0.5 text-[10px] leading-4 text-slate-500" dir="ltr">
                    {stamp}
                  </p>
                ) : current ? (
                  <p className="mt-0.5 text-[10px] leading-4 text-navy-700">{t('الآن')}</p>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
