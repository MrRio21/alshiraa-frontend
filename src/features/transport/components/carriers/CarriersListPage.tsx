import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Building2 } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { EntityStatus } from '@/features/master-data/types'
import {
  useTransportCarriers,
  useChangeTransportCarrierStatus,
  useDeleteTransportCarrier,
} from '../../hooks/useTransportCarriers'
import { TransportEntityStatusBadge } from '../shared/TransportEntityStatusBadge'
import { TransportRowActions } from '../shared/TransportRowActions'
import { TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS } from '../../utils/transportEnums'

export function CarriersListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [city, setCity] = useState('')
  const [status, setStatus] = useState('')

  const { data, isLoading, error } = useTransportCarriers({
    page,
    per_page: 10,
    search: search || undefined,
    city: city || undefined,
    status: status || undefined,
  })
  const { mutate: changeStatus } = useChangeTransportCarrierStatus()
  const { mutate: deleteCarrier } = useDeleteTransportCarrier()

  const carriers = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleToggleStatus = (id: number, name: string, current: EntityStatus) => {
    const next = current === EntityStatus.Active ? EntityStatus.Inactive : EntityStatus.Active
    const verb = next === EntityStatus.Active ? 'تفعيل' : 'إيقاف'
    if (confirm(`هل تريد ${verb} شركة النقل "${name}"؟`)) {
      changeStatus({ id, status: next })
    }
  }

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف شركة النقل "${name}"؟`)) {
      deleteCarrier(id)
    }
  }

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
          <h1 className="text-xl font-bold text-slate-800">شركات النقل</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة شركات النقل — {total} سجل</p>
        </div>
        <Can permission="transport-carriers.store">
          <Link to="/transport/carriers/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              شركة جديدة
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
        <input
          className="input max-w-[160px]"
          placeholder="المدينة"
          value={city}
          onChange={(e) => {
            setCity(e.target.value)
            setPage(1)
          }}
        />
        <select
          className="input max-w-[160px]"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">الرمز</th>
                <th className="table-header-cell">الاسم</th>
                <th className="table-header-cell">التواصل</th>
                <th className="table-header-cell">المدينة</th>
                <th className="table-header-cell">السائقون</th>
                <th className="table-header-cell">المركبات</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell w-32">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : carriers.length === 0 ? (
                <EmptyState
                  title="لا توجد شركات نقل"
                  description="أضف شركة نقل جديدة للبدء"
                  icon={Building2}
                  colSpan={8}
                  action={
                    hasPermission('transport-carriers.store')
                      ? {
                          label: 'إضافة شركة',
                          onClick: () => navigate('/transport/carriers/create'),
                        }
                      : undefined
                  }
                />
              ) : (
                carriers.map((carrier) => (
                  <tr key={carrier.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {carrier.carrier_code}
                    </td>
                    <td className="table-cell">
                      <p className="font-medium">{carrier.name_ar}</p>
                      {carrier.name_en && (
                        <p className="text-xs text-slate-500" dir="ltr">
                          {carrier.name_en}
                        </p>
                      )}
                    </td>
                    <td className="table-cell text-sm">
                      {carrier.contact_person_name && <p>{carrier.contact_person_name}</p>}
                      {carrier.phone && (
                        <p dir="ltr" className="text-slate-600">
                          {carrier.phone}
                        </p>
                      )}
                    </td>
                    <td className="table-cell">{carrier.city ?? '—'}</td>
                    <td className="table-cell text-center">
                      {carrier.drivers_count ?? '—'}
                    </td>
                    <td className="table-cell text-center">
                      {carrier.vehicles_count ?? '—'}
                    </td>
                    <td className="table-cell">
                      <TransportEntityStatusBadge
                        status={carrier.status}
                        label={carrier.status_label}
                      />
                    </td>
                    <td className="table-cell">
                      <TransportRowActions
                        id={carrier.id}
                        basePath="/transport/carriers"
                        name={carrier.name_ar}
                        showPermission="transport-carriers.show"
                        updatePermission="transport-carriers.update"
                        statusPermission="transport-carriers.status"
                        destroyPermission="transport-carriers.destroy"
                        onToggleStatus={() =>
                          handleToggleStatus(carrier.id, carrier.name_ar, carrier.status)
                        }
                        onDelete={() => handleDelete(carrier.id, carrier.name_ar)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && carriers.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
