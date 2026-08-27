import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Route } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { useTransportTrips } from '../../hooks/useTransportTrips'
import {
  TRANSPORT_TRIP_SORT_OPTIONS,
  TRANSPORT_TRIP_STATUS_FILTER_OPTIONS,
} from '../../constants/transportTrip.constants'
import { TransportTripStatusBadge } from './TransportTripStatusBadge'
import type { TransportTripListParams, TransportTripStatus } from '../../types/transportTrip.type'

export function TransportTripsListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [transportOrderId, setTransportOrderId] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const params: TransportTripListParams = {
    page,
    per_page: 10,
    search: search || undefined,
    status: (status || undefined) as TransportTripStatus | undefined,
    transport_order_id: transportOrderId ? Number(transportOrderId) : undefined,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const { data, isLoading, error } = useTransportTrips(params)
  const trips = getPaginatedItems(data)
  const total = getTotalCount(data)

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>حدث خطأ في تحميل البيانات</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">الرحلات</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة رحلات النقل — {total} سجل</p>
        </div>
        <Can permission="transport-trips.store">
          <Link to="/transport/trips/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              رحلة جديدة
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="relative max-w-md flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="بحث برقم الرحلة..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className="input max-w-[160px]"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_TRIP_STATUS_FILTER_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <input
          className="input max-w-[140px]"
          placeholder="رقم الأمر"
          value={transportOrderId}
          onChange={(e) => {
            setTransportOrderId(e.target.value)
            setPage(1)
          }}
        />
        <select
          className="input max-w-[160px]"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          {TRANSPORT_TRIP_SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[100px]"
          value={sortDir}
          onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')}
        >
          <option value="desc">تنازلي</option>
          <option value="asc">تصاعدي</option>
        </select>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">الرحلة</th>
                <th className="table-header-cell">المعاملة</th>
                <th className="table-header-cell">الأمر</th>
                <th className="table-header-cell">السائق</th>
                <th className="table-header-cell">المركبة</th>
                <th className="table-header-cell">الحاويات</th>
                <th className="table-header-cell">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={7} />
              ) : trips.length === 0 ? (
                <EmptyState
                  title="لا توجد رحلات"
                  description="أنشئ رحلة من أمر نقل جاهز"
                  icon={Route}
                  colSpan={7}
                  action={
                    hasPermission('transport-trips.store')
                      ? {
                          label: 'رحلة جديدة',
                          onClick: () => navigate('/transport/trips/create'),
                        }
                      : undefined
                  }
                />
              ) : (
                trips.map((trip) => (
                  <tr key={trip.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      <Link
                        to={`/transport/trips/${trip.id}`}
                        className="text-navy-700 hover:underline"
                      >
                        {trip.trip_number}
                      </Link>
                    </td>
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {trip.transport_order?.shipment?.transaction_number ?? '—'}
                    </td>
                    <td className="table-cell text-sm" dir="ltr">
                      {trip.transport_order?.order_number ?? trip.transport_order_id}
                    </td>
                    <td className="table-cell">
                      {trip.driver?.name_ar ?? trip.driver?.name ?? '—'}
                    </td>
                    <td className="table-cell" dir="ltr">
                      {trip.vehicle?.plate_number ?? trip.vehicle?.vehicle_code ?? '—'}
                    </td>
                    <td className="table-cell text-sm" dir="ltr">
                      {trip.containers_count != null && trip.containers_count > 0
                        ? `${trip.containers_count}`
                        : trip.containers?.length
                          ? String(trip.containers.length)
                          : '—'}
                    </td>
                    <td className="table-cell">
                      <TransportTripStatusBadge
                        status={trip.status}
                        label={trip.status_label}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && trips.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
