import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, FileInput } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { useAuthStore } from '@/store/authStore'
import { useTransportRequests, useDeleteTransportRequest } from '../../hooks/useTransportRequests'
import {
  TRANSPORT_REQUEST_STATUS_FILTER_OPTIONS,
  getTransportRequestPriorityLabel,
  getTransportRequestStatusLabel,
  getTransportRequestStatusVariant,
} from '../../constants/transportRequest.constants'
import type { TransportRequestStatus } from '../../types/transportRequest.type'

export function TransportRequestsListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [clientId, setClientId] = useState<number | null>(null)
  const [pickupCityId, setPickupCityId] = useState<number | null>(null)
  const [deliveryCityId, setDeliveryCityId] = useState<number | null>(null)

  const { data, isLoading, error } = useTransportRequests({
    page,
    per_page: 10,
    search: search || undefined,
    status: (status || undefined) as TransportRequestStatus | undefined,
    client_id: clientId ?? undefined,
    pickup_city_id: pickupCityId ?? undefined,
    delivery_city_id: deliveryCityId ?? undefined,
  })
  const { mutate: deleteRequest } = useDeleteTransportRequest()

  const requests = getPaginatedItems(data)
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
          <h1 className="text-xl font-bold text-slate-800">طلبات النقل</h1>
          <p className="text-slate-500 text-sm mt-0.5">طلبات النقل من الشحنات — {total} سجل</p>
        </div>
        <Can permission="transport-requests.store">
          <Link to="/transport/requests/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              طلب جديد
            </button>
          </Link>
        </Can>
      </div>

      <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="relative max-w-md flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="input pr-9"
            placeholder="البحث..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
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
          {TRANSPORT_REQUEST_STATUS_FILTER_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <div className="min-w-[180px]">
          <ClientSelect
            value={clientId}
            onChange={(id) => {
              setClientId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel="كل العملاء"
          />
        </div>
        <div className="min-w-[160px]">
          <CitySelect
            value={pickupCityId}
            onChange={(id) => {
              setPickupCityId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel="مدينة التحميل"
          />
        </div>
        <div className="min-w-[160px]">
          <CitySelect
            value={deliveryCityId}
            onChange={(id) => {
              setDeliveryCityId(id)
              setPage(1)
            }}
            allowEmpty
            emptyLabel="مدينة التسليم"
          />
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">الرقم</th>
                <th className="table-header-cell">الشحنة</th>
                <th className="table-header-cell">العميل</th>
                <th className="table-header-cell">المسار</th>
                <th className="table-header-cell">الأولوية</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell w-28">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={7} />
              ) : requests.length === 0 ? (
                <EmptyState
                  title="لا توجد طلبات نقل"
                  description="أنشئ طلباً من شحنة جاهزة للنقل"
                  icon={FileInput}
                  colSpan={7}
                  action={
                    hasPermission('transport-requests.store')
                      ? {
                          label: 'طلب جديد',
                          onClick: () => navigate('/transport/requests/create'),
                        }
                      : undefined
                  }
                />
              ) : (
                requests.map((req) => (
                  <tr key={req.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      <Link
                        to={`/transport/requests/${req.id}`}
                        className="text-navy-700 hover:underline"
                      >
                        {req.request_number ?? `#${req.id}`}
                      </Link>
                    </td>
                    <td className="table-cell text-sm" dir="ltr">
                      {req.shipment?.shipment_number ??
                        req.shipment?.transaction_number ??
                        `#${req.shipment_id}`}
                    </td>
                    <td className="table-cell">
                      {req.client?.name_ar ?? req.client?.name ?? '—'}
                    </td>
                    <td className="table-cell text-sm">
                      {(req.pickup_city?.name_ar ?? '—') +
                        ' ← ' +
                        (req.delivery_city?.name_ar ?? '—')}
                    </td>
                    <td className="table-cell">
                      {getTransportRequestPriorityLabel(req.priority)}
                    </td>
                    <td className="table-cell">
                      <StatusBadge
                        variant={getTransportRequestStatusVariant(req.status)}
                        label={req.status_label ?? getTransportRequestStatusLabel(req.status)}
                      />
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <Can permission="transport-requests.show">
                          <Link
                            to={`/transport/requests/${req.id}`}
                            className="text-sm text-navy-700 hover:underline"
                          >
                            عرض
                          </Link>
                        </Can>
                        {(req.status === 'new' || req.status === 'cancelled') && (
                          <Can permission="transport-requests.destroy">
                            <button
                              type="button"
                              className="text-sm text-red-600 hover:underline mr-2"
                              onClick={() => {
                                if (confirm('حذف طلب النقل؟')) deleteRequest(req.id)
                              }}
                            >
                              حذف
                            </button>
                          </Can>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && requests.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
