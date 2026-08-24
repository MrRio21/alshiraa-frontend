import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useTransportTripStatusHistory } from '../../hooks/useTransportTrips'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import { getTransportTripStatusLabel } from '../../constants/transportTrip.constants'

interface Props {
  tripId: number
  enabled?: boolean
}

export function TransportTripStatusHistory({ tripId, enabled = true }: Props) {
  const { data = [], isLoading, error } = useTransportTripStatusHistory(tripId, enabled)

  return (
    <Can permission="transport-trip-status-logs.index">
      <div className="card p-5 space-y-3">
        <h3 className="font-semibold text-slate-800">سجل الحالات</h3>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
        ) : error ? (
          <p className="text-sm text-amber-700">تعذر تحميل سجل الحالات</p>
        ) : data.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد سجلات</p>
        ) : (
          <ul className="space-y-3">
            {data.map((log) => (
              <li
                key={log.id}
                className="flex justify-between gap-3 text-sm border-b border-slate-100 pb-2"
              >
                <div>
                  <p className="font-medium">
                    {(log.from_status
                      ? getTransportTripStatusLabel(log.from_status)
                      : '—') +
                      ' → ' +
                      getTransportTripStatusLabel(log.to_status)}
                  </p>
                  {log.notes && <p className="text-slate-500 text-xs mt-0.5">{log.notes}</p>}
                  {log.created_by_user?.name && (
                    <p className="text-slate-400 text-xs">{log.created_by_user.name}</p>
                  )}
                </div>
                <span className="text-slate-500 text-xs whitespace-nowrap">
                  {formatTransportDateTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Can>
  )
}
