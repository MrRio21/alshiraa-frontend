import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Truck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
import {
  useTransportVehicles,
  useUpdateTransportVehicle,
  useDeleteTransportVehicle,
} from '../../hooks/useTransportVehicles'
import { useTransportCarriers } from '../../hooks/useTransportCarriers'
import { TransportEntityStatusBadge } from '../shared/TransportEntityStatusBadge'
import { TransportRowActions } from '../shared/TransportRowActions'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import {
  TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS,
  TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS,
  formatVehiclePlate,
  formatVehicleDefaultDriverName,
  getTransportVehicleOwnershipLabel,
} from '../../utils/transportEnums'
import type { TransportVehicleOwnershipType } from '../../types/transportVehicle.types'
import { t } from '@/i18n/t'

export function VehiclesListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [ownership, setOwnership] = useState<string>('')
  const [status, setStatus] = useState<string>('all')
  const [carrierId, setCarrierId] = useState<string>('')

  const { data: carriersData } = useTransportCarriers({ per_page: 200, status: 'active' })
  const carriers = getPaginatedItems(carriersData)

  const { data, isLoading, error } = useTransportVehicles({
    page,
    per_page: 10,
    search: search || undefined,
    ownership_type:
      ownership === '' ? undefined : (ownership as TransportVehicleOwnershipType),
    status: status || 'all',
    carrier_id: carrierId === '' ? undefined : Number(carrierId),
  })
  const { mutate: updateVehicle } = useUpdateTransportVehicle()
  const { mutate: deleteVehicle } = useDeleteTransportVehicle()

  const vehicles = getPaginatedItems(data)
  const total = getTotalCount(data)
  const ownershipLabel = TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS.find((option) => option.value === ownership)?.label
  const statusLabel = TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const carrierLabel = carriers.find((carrier) => String(carrier.id) === carrierId)?.name_ar
  const filterChips = [
    ownership && ownershipLabel ? { key: 'ownership', label: ownershipLabel } : null,
    status !== 'all' && statusLabel ? { key: 'status', label: statusLabel } : null,
    carrierId && carrierLabel ? { key: 'carrierId', label: carrierLabel } : null,
  ].filter((chip): chip is { key: string; label: string } => Boolean(chip))

  function clearFilter(key: string) {
    if (key === 'ownership') setOwnership('')
    else if (key === 'status') setStatus('all')
    else if (key === 'carrierId') setCarrierId('')
    setPage(1)
  }

  function resetFilters() {
    setOwnership('')
    setStatus('all')
    setCarrierId('')
    setPage(1)
  }

  const handleToggleActive = (id: number, name: string, isActive: boolean) => {
    const next = !isActive
    const verb = next ? t('تفعيل') : t('إيقاف')
    if (confirm(`هل تريد ${verb} المركبة "${name}"؟`)) {
      updateVehicle({ id, data: { is_active: next } })
    }
  }

  const handleDelete = (id: number, plate: string) => {
    if (confirm(`هل أنت متأكد من حذف المركبة "${plate}"؟`)) {
      deleteVehicle(id)
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('مركبات النقل')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة المركبات —')} {total}  {t('سجل')}</p>
        </div>
        <Can permission="transport-vehicles.store">
          <Link to="/transport/vehicles/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('مركبة جديدة')}
            </button>
          </Link>
        </Can>
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('البحث...')}
        chips={filterChips}
        onClearChip={clearFilter}
        onReset={resetFilters}
        panelId="transport-vehicles-filters"
      >
        <TransportFilterField label={t('الملكية')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[160px]')}
            value={ownership}
            onChange={(e) => {
              setOwnership(e.target.value)
              setPage(1)
            }}
          >
            <option value="">{t('جميع الملكيات')}</option>
            {TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
        <TransportFilterField label={t('الحالة')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[160px]')}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            {TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {t(f.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
        <TransportFilterField label={t('الشركة')} className="col-span-2 sm:col-span-1">
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[200px]')}
            value={carrierId}
            onChange={(e) => {
              setCarrierId(e.target.value)
              setPage(1)
            }}
          >
            <option value="">{t('جميع الشركات')}</option>
            {carriers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_ar}
              </option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className={`w-full table-sticky-actions ${hideCols({ 3: 'lg', 4: 'lg', 5: 'xl', 6: 'xl' })}`}>
            <thead className="table-header">
              <tr>
                <th className="table-header-cell">{t('الرمز')}</th>
                <th className="table-header-cell">{t('اللوحة')}</th>
                <th className="table-header-cell">{t('النوع')}</th>
                <th className="table-header-cell">{t('الملكية')}</th>
                <th className="table-header-cell">{t('الشركة')}</th>
                <th className="table-header-cell">{t('السائق الافتراضي')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-32">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : vehicles.length === 0 ? (
                <EmptyState
                  title={t('لا توجد مركبات')}
                  description={t('أضف مركبة جديدة للبدء')}
                  icon={Truck}
                  colSpan={8}
                  action={
                    hasPermission('transport-vehicles.store')
                      ? {
                          label: t('إضافة مركبة'),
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
                    <td className="table-cell" dir="ltr">
                      {formatVehiclePlate(vehicle)}
                    </td>
                    <td className="table-cell">{vehicle.vehicle_type ?? '—'}</td>
                    <td className="table-cell">
                      {getTransportVehicleOwnershipLabel(vehicle.ownership_type)}
                    </td>
                    <td className="table-cell">{vehicle.carrier?.name_ar ?? '—'}</td>
                    <td className="table-cell">
                      {formatVehicleDefaultDriverName(vehicle.default_driver)}
                    </td>
                    <td className="table-cell">
                      <TransportEntityStatusBadge isActive={vehicle.is_active} />
                    </td>
                    <td className="table-cell">
                      <TransportRowActions
                        id={vehicle.id}
                        basePath="/transport/vehicles"
                        name={vehicle.vehicle_code}
                        showPermission="transport-vehicles.show"
                        updatePermission="transport-vehicles.update"
                        destroyPermission="transport-vehicles.destroy"
                        onToggleStatus={() =>
                          handleToggleActive(
                            vehicle.id,
                            vehicle.vehicle_code,
                            vehicle.is_active
                          )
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
        {!isLoading && vehicles.length > 0 ? (
          <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
        ) : null}
      </div>
    </TransportListPageLayout>
  )
}
