import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
import {
  useTransportDrivers,
  useUpdateTransportDriver,
  useDeleteTransportDriver,
} from '../../hooks/useTransportDrivers'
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
  TRANSPORT_DRIVER_TYPE_OPTIONS,
  TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS,
  getTransportDriverTypeLabel,
} from '../../utils/transportEnums'
import type { TransportDriverType } from '../../types/transportDriver.types'
import { t } from '@/i18n/t'

export function DriversListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [driverType, setDriverType] = useState<string>('')
  const [status, setStatus] = useState<string>('all')
  const [carrierId, setCarrierId] = useState<string>('')

  const { data: carriersData } = useTransportCarriers({ per_page: 200, status: 'active' })
  const carriers = getPaginatedItems(carriersData)

  const { data, isLoading, error } = useTransportDrivers({
    page,
    per_page: 10,
    search: search || undefined,
    driver_type: driverType === '' ? undefined : (driverType as TransportDriverType),
    status: status || 'all',
    carrier_id: carrierId === '' ? undefined : Number(carrierId),
  })
  const { mutate: updateDriver } = useUpdateTransportDriver()
  const { mutate: deleteDriver } = useDeleteTransportDriver()

  const drivers = getPaginatedItems(data)
  const total = getTotalCount(data)
  const typeLabel = TRANSPORT_DRIVER_TYPE_OPTIONS.find((option) => option.value === driverType)?.label
  const statusLabel = TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const carrierLabel = carriers.find((carrier) => String(carrier.id) === carrierId)?.name_ar
  const filterChips = [
    driverType && typeLabel ? { key: 'driverType', label: typeLabel } : null,
    status !== 'all' && statusLabel ? { key: 'status', label: statusLabel } : null,
    carrierId && carrierLabel ? { key: 'carrierId', label: carrierLabel } : null,
  ].filter((chip): chip is { key: string; label: string } => Boolean(chip))

  function clearFilter(key: string) {
    if (key === 'driverType') setDriverType('')
    else if (key === 'status') setStatus('all')
    else if (key === 'carrierId') setCarrierId('')
    setPage(1)
  }

  function resetFilters() {
    setDriverType('')
    setStatus('all')
    setCarrierId('')
    setPage(1)
  }

  const handleToggleActive = (id: number, name: string, isActive: boolean) => {
    const next = !isActive
    const verb = next ? t('تفعيل') : t('إيقاف')
    if (confirm(`هل تريد ${verb} السائق "${name}"؟`)) {
      updateDriver({ id, data: { is_active: next } })
    }
  }

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف السائق "${name}"؟`)) {
      deleteDriver(id)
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
          <h1 className="text-xl font-bold text-slate-800">{t('السائقون')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة سائقي النقل —')} {total}  {t('سجل')}</p>
        </div>
        <Can permission="transport-drivers.store">
          <Link to="/transport/drivers/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('سائق جديد')}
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
        panelId="transport-drivers-filters"
      >
        <TransportFilterField label={t('النوع')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[160px]')}
            value={driverType}
            onChange={(e) => {
              setDriverType(e.target.value)
              setPage(1)
            }}
          >
            <option value="">{t('جميع الأنواع')}</option>
            {TRANSPORT_DRIVER_TYPE_OPTIONS.map((o) => (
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
                <th className="table-header-cell">{t('الاسم')}</th>
                <th className="table-header-cell">{t('النوع')}</th>
                <th className="table-header-cell">{t('الشركة')}</th>
                <th className="table-header-cell">{t('الهاتف')}</th>
                <th className="table-header-cell">{t('الرخصة')}</th>
                <th className="table-header-cell">{t('الحالة')}</th>
                <th className="table-header-cell w-32">{t('الإجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : drivers.length === 0 ? (
                <EmptyState
                  title={t('لا يوجد سائقون')}
                  description={t('أضف سائقاً جديداً للبدء')}
                  icon={Users}
                  colSpan={8}
                  action={
                    hasPermission('transport-drivers.store')
                      ? {
                          label: t('إضافة سائق'),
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
                    <td className="table-cell font-medium">{driver.name_ar}</td>
                    <td className="table-cell">
                      {getTransportDriverTypeLabel(driver.driver_type)}
                    </td>
                    <td className="table-cell">{driver.carrier?.name_ar ?? '—'}</td>
                    <td className="table-cell" dir="ltr">
                      {driver.phone ?? '—'}
                    </td>
                    <td className="table-cell text-sm">
                      {driver.license_expiry_date ?? '—'}
                    </td>
                    <td className="table-cell">
                      <TransportEntityStatusBadge isActive={driver.is_active} />
                    </td>
                    <td className="table-cell">
                      <TransportRowActions
                        id={driver.id}
                        basePath="/transport/drivers"
                        name={driver.name_ar}
                        showPermission="transport-drivers.show"
                        updatePermission="transport-drivers.update"
                        destroyPermission="transport-drivers.destroy"
                        onToggleStatus={() =>
                          handleToggleActive(driver.id, driver.name_ar, driver.is_active)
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
        {!isLoading && drivers.length > 0 ? (
          <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
        ) : null}
      </div>
    </TransportListPageLayout>
  )
}
