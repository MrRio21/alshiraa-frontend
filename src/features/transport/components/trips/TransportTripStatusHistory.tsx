import { useState } from 'react'
import axios from 'axios'
import { ChevronDown, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useTransportTripStatusHistory } from '../../hooks/useTransportTrips'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import {
  getTransportTripStatusLabel,
  TRANSPORT_TRIP_PERMISSIONS,
} from '../../constants/transportTrip.constants'
import { isPickupPort, statusLogActorName, statusLogOccurredAt } from '../../utils/transportTrip.helpers'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface Props {
  trip: TransportTrip
  enabled?: boolean
}

const PREVIEW_COUNT = 4

export function TransportTripStatusHistory({ trip, enabled = true }: Props) {
  const { data = [], isLoading, error } = useTransportTripStatusHistory(trip.id, enabled)
  const pickupIsPort = isPickupPort(trip)
  const [expanded, setExpanded] = useState(false)
  const rows = [...data].reverse()
  const visible = expanded ? rows : rows.slice(0, PREVIEW_COUNT)
  const hiddenCount = Math.max(rows.length - PREVIEW_COUNT, 0)

  return (
    <Can permission={TRANSPORT_TRIP_PERMISSIONS.statusLogsIndex}>
      <section className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
        <h3 className="text-xs font-medium text-slate-500">{t('سجل النشاط')}</h3>
        {isLoading ? (
          <Loader2 className="mt-2 h-4 w-4 animate-spin text-navy-700" />
        ) : error ? (
          <p className="mt-1.5 text-xs text-amber-700">
            {axios.isAxiosError(error) && error.response?.status === 403
              ? t('ليست لديك صلاحية عرض سجل التنفيذ')
              : axios.isAxiosError(error) && error.response?.status === 404
                ? t('سجل التنفيذ غير متاح من الخادم لهذه الرحلة')
                : t('تعذر تحميل سجل الحالات')}
          </p>
        ) : rows.length === 0 ? (
          <p className="mt-1.5 text-xs text-slate-500">{t('لا توجد حركات مسجّلة بعد')}</p>
        ) : (
          <>
            <ul className="mt-1.5 divide-y divide-slate-200/80">
              {visible.map((log) => {
                const actor = statusLogActorName(log)
                const occurred = statusLogOccurredAt(log)
                const stamp = occurred ? formatTransportDateTime(occurred) : null
                return (
                  <li key={log.id} className="flex flex-wrap items-start justify-between gap-3 py-1.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-5 text-slate-800">
                        {log.to_status_label ||
                          getTransportTripStatusLabel(log.to_status, { pickupIsPort })}
                      </p>
                      <p className="text-[11px] leading-4 text-slate-500">
                        {stamp && stamp !== '—' ? (
                          <span dir="ltr" className="[unicode-bidi:isolate]">
                            {stamp}
                          </span>
                        ) : null}
                        {stamp && stamp !== '—' && actor ? ' · ' : null}
                        {actor ? `بواسطة ${actor}` : null}
                      </p>
                      {log.notes ? <p className="mt-0.5 text-[11px] text-slate-500">{log.notes}</p> : null}
                    </div>
                  </li>
                )
              })}
            </ul>
            {hiddenCount > 0 ? (
              <button
                type="button"
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-navy-700 hover:underline"
                onClick={() => setExpanded((value) => !value)}
              >
                <ChevronDown className={`h-3 w-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                {expanded ? t('إخفاء السجل الكامل') : `عرض سجل التنفيذ الكامل (${hiddenCount})`}
              </button>
            ) : null}
          </>
        )}
      </section>
    </Can>
  )
}
