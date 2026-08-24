import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useTransportTrip } from '../../hooks/useTransportTrips'
import { TransportTripSummaryCard } from './TransportTripSummaryCard'
import { TransportTripAssignmentCard } from './TransportTripAssignmentCard'
import { TransportTripStatusBadge } from './TransportTripStatusBadge'
import { TransportTripActions } from './TransportTripActions'
import { TransportTripStatusHistory } from './TransportTripStatusHistory'
import { TransportPodSection } from '../pod/TransportPodSection'
import { TransportExpensesSection } from '../expenses/TransportExpensesSection'

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'history', label: 'سجل الحالات' },
  { id: 'pod', label: 'إثبات التسليم' },
  { id: 'expenses', label: 'المصروفات' },
] as const

type TabId = (typeof TABS)[number]['id']

export function TransportTripDetailsPage() {
  const { id } = useParams()
  const tripId = id ? parseInt(id, 10) : 0
  const [tab, setTab] = useState<TabId>('overview')
  const { data: trip, isLoading } = useTransportTrip(tripId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!trip) {
    return <div className="p-8 text-center text-slate-500">الرحلة غير موجودة</div>
  }

  const podTabAllowed =
    trip.status === 'delivered' || trip.status === 'completed' || Boolean(trip.has_pod)

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/transport/trips" className="hover:text-navy-700 transition-colors">
              الرحلات
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>التفاصيل</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-slate-800" dir="ltr">
              {trip.trip_number}
            </h1>
            <TransportTripStatusBadge status={trip.status} label={trip.status_label} />
          </div>
        </div>

        <TransportTripActions trip={trip} />
      </div>

      <div className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id
                ? 'border-navy-700 text-navy-800'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          <TransportTripSummaryCard trip={trip} />
          <TransportTripAssignmentCard trip={trip} />
        </div>
      )}

      {tab === 'history' && <TransportTripStatusHistory tripId={trip.id} enabled />}

      {tab === 'pod' && (
        <Can permission="transport-pod.show">
          {podTabAllowed ? (
            <TransportPodSection trip={trip} enabled />
          ) : (
            <div className="card p-6 text-sm text-slate-500">
              إثبات التسليم متاح بعد وصول الرحلة لحالة التسليم.
            </div>
          )}
        </Can>
      )}

      {tab === 'expenses' && (
        <Can permission="transport-expenses.index">
          <TransportExpensesSection
            tripId={trip.id}
            orderId={trip.transport_order_id}
            enabled
          />
        </Can>
      )}
    </div>
  )
}
