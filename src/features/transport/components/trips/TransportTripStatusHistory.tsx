import axios from 'axios'
import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useTransportTripStatusHistory } from '../../hooks/useTransportTrips'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import {
  getTransportTripStatusLabel,
  TRANSPORT_TRIP_PERMISSIONS,
} from '../../constants/transportTrip.constants'
import { isPickupPort, statusLogActorName, statusLogOccurredAt } from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'

interface Props {
  trip: TransportTrip
  enabled?: boolean
}

export function TransportTripStatusHistory({ trip, enabled = true }: Props) {
  const { data = [], isLoading, error } = useTransportTripStatusHistory(trip.id, enabled)
  const pickupIsPort = isPickupPort(trip)

  return (
    <Can permission={TRANSPORT_TRIP_PERMISSIONS.statusLogsIndex}>
      <div className="card p-5 space-y-3">
        <h3 className="font-semibold text-slate-800">سجل التنفيذ</h3>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
        ) : error ? (
          <p className="text-sm text-amber-700">
            {axios.isAxiosError(error) && error.response?.status === 403
              ? 'ليست لديك صلاحية عرض سجل التنفيذ'
              : axios.isAxiosError(error) && error.response?.status === 404
                ? 'سجل التنفيذ غير متاح من الخادم لهذه الرحلة'
                : 'تعذر تحميل سجل الحالات'}
          </p>
        ) : data.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد حركات مسجّلة بعد</p>
        ) : (
          <ul className="space-y-2">
            {[...data].reverse().map((log) => (
              <li
                key={log.id}
                className="flex justify-between gap-3 text-sm border-b border-slate-100 pb-2 last:border-0"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-800">
                    {log.to_status_label ||
                      getTransportTripStatusLabel(log.to_status, { pickupIsPort })}
                  </p>
                  {log.from_status ? (
                    <p className="text-[11px] text-slate-400">
                      من {log.from_status_label || getTransportTripStatusLabel(log.from_status, { pickupIsPort })}
                    </p>
                  ) : null}
                  {log.notes && <p className="text-slate-500 text-xs mt-0.5">{log.notes}</p>}
                  {statusLogActorName(log) && (
                    <p className="text-slate-400 text-xs">{statusLogActorName(log)}</p>
                  )}
                </div>
                <span className="text-slate-500 text-xs whitespace-nowrap">
                  {formatTransportDateTime(statusLogOccurredAt(log))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Can>
  )
}
