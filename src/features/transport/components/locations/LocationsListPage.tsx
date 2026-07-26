import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, MapPin } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { EntityStatus } from '@/features/master-data/types'
import {
  useTransportLocations,
  useChangeTransportLocationStatus,
} from '../../hooks/useTransportLocations'
import { useClients } from '@/features/clients/hooks/useClients'
import { TransportEntityStatusBadge } from '../shared/TransportEntityStatusBadge'
import { TransportRowActions } from '../shared/TransportRowActions'
import {
  TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS,
  TRANSPORT_LOCATION_TYPE_OPTIONS,
  getTransportLocationTypeLabel,
} from '../../utils/transportEnums'
import { TransportLocationType } from '../../types/transportLocation.types'

export function LocationsListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [locationType, setLocationType] = useState<string>('')
  const [clientId, setClientId] = useState<string>('')
  const [city, setCity] = useState('')
  const [status, setStatus] = useState('')
  const [requiresAppointment, setRequiresAppointment] = useState(false)

  const { data: clientsData } = useClients({ per_page: 200 })
  const clients = getPaginatedItems(clientsData)

  const { data, isLoading, error } = useTransportLocations({
    page,
    per_page: 10,
    search: search || undefined,
    location_type: locationType === '' ? undefined : (Number(locationType) as TransportLocationType),
    client_id: clientId === '' ? undefined : Number(clientId),
    city: city || undefined,
    status: status || undefined,
    requires_appointment: requiresAppointment ? 1 : undefined,
  })
  const { mutate: changeStatus } = useChangeTransportLocationStatus()

  const locations = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleToggleStatus = (id: number, name: string, current: EntityStatus) => {
    const next = current === EntityStatus.Active ? EntityStatus.Inactive : EntityStatus.Active
    const verb = next === EntityStatus.Active ? 'تفعيل' : 'إيقاف'
    if (confirm(`هل تريد ${verb} الموقع "${name}"؟`)) {
      changeStatus({ id, status: next })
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
          <h1 className="text-xl font-bold text-slate-800">مواقع النقل</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة المواقع — {total} سجل</p>
        </div>
        <Can permission="transport-locations.store">
          <Link to="/transport/locations/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              موقع جديد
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
          className="input max-w-[150px]"
          value={locationType}
          onChange={(e) => {
            setLocationType(e.target.value)
            setPage(1)
          }}
        >
          <option value="">كل الأنواع</option>
          {TRANSPORT_LOCATION_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[160px]"
          value={clientId}
          onChange={(e) => {
            setClientId(e.target.value)
            setPage(1)
          }}
        >
          <option value="">كل العملاء</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name_ar || c.name}
            </option>
          ))}
        </select>
        <input
          className="input max-w-[140px]"
          placeholder="المدينة"
          value={city}
          onChange={(e) => {
            setCity(e.target.value)
            setPage(1)
          }}
        />
        <select
          className="input max-w-[140px]"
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
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={requiresAppointment}
            onChange={(e) => {
              setRequiresAppointment(e.target.checked)
              setPage(1)
            }}
          />
          يتطلب موعداً
        </label>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">الرمز</th>
                <th className="table-header-cell">الاسم</th>
                <th className="table-header-cell">النوع</th>
                <th className="table-header-cell">العميل</th>
                <th className="table-header-cell">المدينة</th>
                <th className="table-header-cell">التواصل</th>
                <th className="table-header-cell">موعد</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell w-28">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={9} />
              ) : locations.length === 0 ? (
                <EmptyState
                  title="لا توجد مواقع"
                  description="أضف موقعاً جديداً للبدء"
                  icon={MapPin}
                  colSpan={9}
                  action={
                    hasPermission('transport-locations.store')
                      ? {
                          label: 'إضافة موقع',
                          onClick: () => navigate('/transport/locations/create'),
                        }
                      : undefined
                  }
                />
              ) : (
                locations.map((location) => (
                  <tr key={location.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {location.location_code}
                    </td>
                    <td className="table-cell">
                      <p className="font-medium">{location.name_ar}</p>
                      {location.name_en && (
                        <p className="text-xs text-slate-500" dir="ltr">
                          {location.name_en}
                        </p>
                      )}
                    </td>
                    <td className="table-cell">
                      {getTransportLocationTypeLabel(location.location_type)}
                    </td>
                    <td className="table-cell">
                      {location.client?.name_ar ?? location.client?.name ?? '—'}
                    </td>
                    <td className="table-cell">{location.city}</td>
                    <td className="table-cell text-sm">
                      {location.contact_name && <p>{location.contact_name}</p>}
                      {location.contact_phone && (
                        <p dir="ltr" className="text-slate-600">
                          {location.contact_phone}
                        </p>
                      )}
                    </td>
                    <td className="table-cell">
                      {location.requires_appointment ? 'نعم' : 'لا'}
                    </td>
                    <td className="table-cell">
                      <TransportEntityStatusBadge
                        status={location.status}
                        label={location.status_label}
                      />
                    </td>
                    <td className="table-cell">
                      <TransportRowActions
                        id={location.id}
                        basePath="/transport/locations"
                        name={location.name_ar}
                        showPermission="transport-locations.show"
                        updatePermission="transport-locations.update"
                        statusPermission="transport-locations.status"
                        onToggleStatus={() =>
                          handleToggleStatus(location.id, location.name_ar, location.status)
                        }
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && locations.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
