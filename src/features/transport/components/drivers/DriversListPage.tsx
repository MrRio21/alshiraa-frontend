import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Users } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { Pagination } from '@/components/shared/Pagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import {
  useTransportDrivers,
  useChangeTransportDriverStatus,
  useDeleteTransportDriver,
} from '../../hooks/useTransportDrivers'
import { useTransportCarriers } from '../../hooks/useTransportCarriers'
import { TransportDriverStatusBadge } from '../shared/TransportDriverStatusBadge'
import { TransportRowActions } from '../shared/TransportRowActions'
import {
  TRANSPORT_DRIVER_TYPE_OPTIONS,
  TRANSPORT_DRIVER_STATUS_FILTER_OPTIONS,
  getTransportDriverTypeLabel,
} from '../../utils/transportEnums'
import {
  TransportDriverStatus,
  TransportDriverType,
} from '../../types/transportDriver.types'
import { StatusBadge } from '@/components/shared/StatusBadge'

export function DriversListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [driverType, setDriverType] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [carrierId, setCarrierId] = useState<string>('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [licenseExpiryFrom, setLicenseExpiryFrom] = useState('')
  const [licenseExpiryTo, setLicenseExpiryTo] = useState('')

  const { data: carriersData } = useTransportCarriers({ per_page: 200, status: 'active' })
  const carriers = getPaginatedItems(carriersData)

  const { data, isLoading, error } = useTransportDrivers({
    page,
    per_page: 10,
    search: search || undefined,
    driver_type: driverType === '' ? undefined : (Number(driverType) as TransportDriverType),
    status: status === '' ? undefined : Number(status),
    carrier_id: carrierId === '' ? undefined : Number(carrierId),
    available: availableOnly ? 1 : undefined,
    license_expiry_from: licenseExpiryFrom || undefined,
    license_expiry_to: licenseExpiryTo || undefined,
  })
  const { mutate: changeStatus } = useChangeTransportDriverStatus()
  const { mutate: deleteDriver } = useDeleteTransportDriver()

  const drivers = getPaginatedItems(data)
  const total = getTotalCount(data)

  const handleChangeStatus = (id: number, name: string, current: TransportDriverStatus) => {
    const next = prompt(
      `أدخل الحالة الجديدة للسائق "${name}":\n0=غير نشط، 1=متاح، 2=في رحلة، 3=موقوف، 4=إجازة\nالحالة الحالية: ${current}`
    )
    if (next === null) return
    const parsed = Number(next)
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 4) {
      alert('قيمة حالة غير صالحة')
      return
    }
    changeStatus({ id, status: parsed })
  }

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف السائق "${name}"؟`)) {
      deleteDriver(id)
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
          <h1 className="text-xl font-bold text-slate-800">سائقو النقل</h1>
          <p className="text-slate-500 text-sm mt-0.5">إدارة السائقين — {total} سجل</p>
        </div>
        <Can permission="transport-drivers.store">
          <Link to="/transport/drivers/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              سائق جديد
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
          value={driverType}
          onChange={(e) => {
            setDriverType(e.target.value)
            setPage(1)
          }}
        >
          <option value="">جميع الأنواع</option>
          {TRANSPORT_DRIVER_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[160px]"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
        >
          {TRANSPORT_DRIVER_STATUS_FILTER_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <select
          className="input max-w-[180px]"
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
        <input
          type="date"
          className="input max-w-[160px]"
          value={licenseExpiryFrom}
          onChange={(e) => {
            setLicenseExpiryFrom(e.target.value)
            setPage(1)
          }}
          title="انتهاء الرخصة من"
        />
        <input
          type="date"
          className="input max-w-[160px]"
          value={licenseExpiryTo}
          onChange={(e) => {
            setLicenseExpiryTo(e.target.value)
            setPage(1)
          }}
          title="انتهاء الرخصة إلى"
        />
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => {
              setAvailableOnly(e.target.checked)
              setPage(1)
            }}
          />
          المتاحون فقط
        </label>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">الرمز</th>
                <th className="table-header-cell">الاسم</th>
                <th className="table-header-cell">الهاتف</th>
                <th className="table-header-cell">النوع</th>
                <th className="table-header-cell">الناقل</th>
                <th className="table-header-cell">انتهاء الرخصة</th>
                <th className="table-header-cell">الحالة</th>
                <th className="table-header-cell">التوفر</th>
                <th className="table-header-cell w-32">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={9} />
              ) : drivers.length === 0 ? (
                <EmptyState
                  title="لا يوجد سائقون"
                  description="أضف سائقاً جديداً للبدء"
                  icon={Users}
                  colSpan={9}
                  action={
                    hasPermission('transport-drivers.store')
                      ? {
                          label: 'إضافة سائق',
                          onClick: () => navigate('/transport/drivers/create'),
                        }
                      : undefined
                  }
                />
              ) : (
                drivers.map((driver) => (
                  <tr key={driver.id} className="table-row">
                    <td className="table-cell font-mono text-sm" dir="ltr">
                      {driver.driver_code}
                    </td>
                    <td className="table-cell">
                      <p className="font-medium">{driver.name_ar}</p>
                      {driver.name_en && (
                        <p className="text-xs text-slate-500" dir="ltr">
                          {driver.name_en}
                        </p>
                      )}
                    </td>
                    <td className="table-cell" dir="ltr">
                      {driver.phone ?? '—'}
                    </td>
                    <td className="table-cell">
                      {getTransportDriverTypeLabel(driver.driver_type)}
                    </td>
                    <td className="table-cell">
                      {driver.carrier?.name_ar ?? '—'}
                    </td>
                    <td className="table-cell text-sm" dir="ltr">
                      {driver.license_expiry_date
                        ? new Date(driver.license_expiry_date).toLocaleDateString('ar-SA')
                        : '—'}
                    </td>
                    <td className="table-cell">
                      <TransportDriverStatusBadge
                        status={driver.status}
                        label={driver.status_label}
                      />
                    </td>
                    <td className="table-cell">
                      {driver.is_available != null ? (
                        <StatusBadge
                          variant={driver.is_available ? 'success' : 'neutral'}
                          label={driver.is_available ? 'متاح' : 'غير متاح'}
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="table-cell">
                      <TransportRowActions
                        id={driver.id}
                        basePath="/transport/drivers"
                        name={driver.name_ar}
                        showPermission="transport-drivers.show"
                        updatePermission="transport-drivers.update"
                        statusPermission="transport-drivers.status"
                        destroyPermission="transport-drivers.destroy"
                        onToggleStatus={() =>
                          handleChangeStatus(driver.id, driver.name_ar, driver.status)
                        }
                        onDelete={() => handleDelete(driver.id, driver.name_ar)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && drivers.length > 0 && (
        <Pagination meta={data?.meta} onPageChange={setPage} />
      )}
    </div>
  )
}
