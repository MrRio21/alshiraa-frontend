import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Truck } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useAuthStore } from '@/store/authStore'
import {
  useTransportVehicles,
  useChangeTransportVehicleStatus,
  useDeleteTransportVehicle,
} from '../../hooks/useTransportVehicles'
import { useTransportCarriers } from '../../hooks/useTransportCarriers'
import { TransportVehicleStatusBadge } from '../shared/TransportVehicleStatusBadge'
import { TransportRowActions } from '../shared/TransportRowActions'
import {
  TRANSPORT_VEHICLE_CATEGORY_OPTIONS,
  TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS,
  TRANSPORT_VEHICLE_STATUS_FILTER_OPTIONS,
  formatVehiclePlate,
  getTransportVehicleCategoryLabel,
  getTransportVehicleOwnershipLabel,
} from '../../utils/transportEnums'
import {
  TransportVehicleCategory,
  TransportVehicleOwnershipType,
  TransportVehicleStatus,
} from '../../types/transportVehicle.types'

export function VehiclesListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('')
  const [ownership, setOwnership] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [carrierId, setCarrierId] = useState<string>('')
  const [availableOnly, setAvailableOnly] = useState(false)

  const { data: carriersData } = useTransportCarriers({ per_page: 200, status: 'active' })
  const carriers = getPaginatedItems(carriersData)

  const { data, isLoading, error } = useTransportVehicles({
    page,
    per_page: 10,
    search: search || undefined,
    vehicle_category: category === '' ? undefined : (Number(category) as TransportVehicleCategory),
    ownership_type: ownership === '' ? undefined : (Number(ownership) as TransportVehicleOwnershipType),
    status: status === '' ? undefined : Number(status),
    carrier_id: carrierId === '' ? undefined : Number(carrierId),
    available: availableOnly ? 1 : undefined,
  })
  const { mutate: changeStatus } = useChangeTransportVehicleStatus()
  const { mutate: deleteVehicle } = useDeleteTransportVehicle()

  const vehicles = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleChangeStatus = (id: number, name: string, current: TransportVehicleStatus) => {
    const next = prompt(
      `أدخل الحالة الجديدة للمركبة "${name}":\n0=غير نشط، 1=متاح، 2=في رحلة، 3=صيانة، 4=موقوف\nالحالة الحالية: ${current}`
    )
    if (next === null) return
    const parsed = Number(next)
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 4) {
      alert('قيمة حالة غير صالحة')
      return
    }
    changeStatus({ id, status: parsed })
  }

  const handleDelete = (id: number, plate: string) => {
    if (confirm(`هل أنت متأكد من حذف المركبة "${plate}"؟`)) {
      deleteVehicle(id)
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
          <h1 className="text-xl font-bold text-slate-800">مركبات النقل</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة المركبات — {total} سجل</p>
        </div>
        <Can permission="transport-vehicles.store">
          <Link to="/transport/vehicles/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              مركبة جديدة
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
          className="input max-w-[140px]"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value)
            setPage(1)
          }}
        >
          <option value="">كل الفئات</option>
          {TRANSPORT_VEHICLE_CATEGORY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[140px]"
          value={ownership}
          onChange={(e) => {
            setOwnership(e.target.value)
            setPage(1)
          }}
        >
          <option value="">كل الملكيات</option>
          {TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[140px]"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_VEHICLE_STATUS_FILTER_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[160px]"
          value={carrierId}
          onChange={(e) => {
            setCarrierId(e.target.value)
            setPage(1)
          }}
        >
          <option value="">جميع الناقلين</option>
          {carriers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name_ar}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => {
              setAvailableOnly(e.target.checked)
              setPage(1)
            }}
          />
          المتاحة فقط
        </label>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">الرمز</th>
                <th className="table-header-cell">اللوحة</th>
                <th className="table-header-cell">الفئة</th>
                <th className="table-header-cell">الملكية</th>
                <th className="table-header-cell">الناقل</th>
                <th className="table-header-cell">الماركة/الموديل</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell">التوفر</th>
                <th className="table-header-cell w-32">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={9} />
              ) : vehicles.length === 0 ? (
                <EmptyState
                  title="لا توجد مركبات"
                  description="أضف مركبة جديدة للبدء"
                  icon={Truck}
                  colSpan={9}
                  action={
                    hasPermission('transport-vehicles.store')
                      ? {
                          label: 'إضافة مركبة',
                          onClick: () => navigate('/transport/vehicles/create'),
                        }
                      : undefined
                  }
                />
              ) : (
                vehicles.map((vehicle) => (
                  <tr key={vehicle.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {vehicle.vehicle_code}
                    </td>
                    <td className="table-cell font-medium" dir="ltr">
                      {formatVehiclePlate(vehicle)}
                    </td>
                    <td className="table-cell">
                      {getTransportVehicleCategoryLabel(vehicle.vehicle_category)}
                    </td>
                    <td className="table-cell">
                      {getTransportVehicleOwnershipLabel(vehicle.ownership_type)}
                    </td>
                    <td className="table-cell">{vehicle.carrier?.name_ar ?? '—'}</td>
                    <td className="table-cell text-sm">
                      {[vehicle.make, vehicle.model, vehicle.model_year].filter(Boolean).join(' ') ||
                        '—'}
                    </td>
                    <td className="table-cell">
                      <TransportVehicleStatusBadge
                        status={vehicle.status}
                        label={vehicle.status_label}
                      />
                    </td>
                    <td className="table-cell">
                      {vehicle.is_available != null ? (
                        <StatusBadge
                          variant={vehicle.is_available ? 'success' : 'neutral'}
                          label={vehicle.is_available ? 'متاح' : 'غير متاح'}
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="table-cell">
                      <TransportRowActions
                        id={vehicle.id}
                        basePath="/transport/vehicles"
                        name={formatVehiclePlate(vehicle)}
                        showPermission="transport-vehicles.show"
                        updatePermission="transport-vehicles.update"
                        statusPermission="transport-vehicles.status"
                        destroyPermission="transport-vehicles.destroy"
                        onToggleStatus={() =>
                          handleChangeStatus(vehicle.id, formatVehiclePlate(vehicle), vehicle.status)
                        }
                        onDelete={() =>
                          handleDelete(vehicle.id, formatVehiclePlate(vehicle))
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

      {!isLoading && vehicles.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
