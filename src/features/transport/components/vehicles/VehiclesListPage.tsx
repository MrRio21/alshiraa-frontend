import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Truck, Building2, Handshake, Weight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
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
import {
  EmptyValue,
  IdentityCell,
  MetaLine,
  MetaStack,
  PlateBadge,
  RegisterAvatar,
  RegisterCell,
  RegisterRow,
  RegisterRowActions,
  RegisterSkeleton,
  RegisterTable,
  RegisterTag,
  RelatedLink,
  StatusPill,
} from '../shared/TransportRegisterTable'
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
import type {
  TransportVehicle,
  TransportVehicleOwnershipType,
} from '../../types/transportVehicle.types'
import { EXPIRY_FILTER_OPTIONS } from '@/features/hr/utils/hrEnums'
import { t } from '@/i18n/t'

function vehicleTitle(vehicle: TransportVehicle): string {
  const makeModel = [vehicle.make, vehicle.model].filter(Boolean).join(' ')
  return makeModel || vehicle.vehicle_type || vehicle.vehicle_code
}

function formatCapacity(value: TransportVehicle['capacity_weight_kg']): string | null {
  if (value == null || value === '') return null
  const kg = Number(value)
  if (!Number.isFinite(kg) || kg <= 0) return null
  return kg >= 1000
    ? `${(kg / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} ${t('طن')}`
    : `${kg.toLocaleString('en-US')} ${t('كجم')}`
}

export function VehiclesListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [ownership, setOwnership] = useState<string>('')
  const [status, setStatus] = useState<string>('all')
  const [carrierId, setCarrierId] = useState<string>('')
  const [expiring, setExpiring] = useState<string>('')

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
    expiring_within_days: expiring === '' ? undefined : Number(expiring),
  })
  const { mutate: updateVehicle } = useUpdateTransportVehicle()
  const { mutate: deleteVehicle } = useDeleteTransportVehicle()

  const vehicles = getPaginatedItems(data)
  const total = getTotalCount(data)
  const ownershipLabel = TRANSPORT_VEHICLE_OWNERSHIP_OPTIONS.find((option) => option.value === ownership)?.label
  const statusLabel = TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const carrierLabel = carriers.find((carrier) => String(carrier.id) === carrierId)?.name_ar
  const expiringLabel = EXPIRY_FILTER_OPTIONS.find((option) => option.value === expiring)?.label
  const filterChips = [
    ownership && ownershipLabel ? { key: 'ownership', label: ownershipLabel } : null,
    status !== 'all' && statusLabel ? { key: 'status', label: statusLabel } : null,
    carrierId && carrierLabel ? { key: 'carrierId', label: carrierLabel } : null,
    expiring && expiringLabel ? { key: 'expiring', label: t(expiringLabel) } : null,
  ].filter((chip): chip is { key: string; label: string } => Boolean(chip))

  function clearFilter(key: string) {
    if (key === 'ownership') setOwnership('')
    else if (key === 'status') setStatus('all')
    else if (key === 'carrierId') setCarrierId('')
    else if (key === 'expiring') setExpiring('')
    setPage(1)
  }

  function resetFilters() {
    setOwnership('')
    setStatus('all')
    setCarrierId('')
    setExpiring('')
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
        <TransportFilterField label={t('المستندات')} className="col-span-2 sm:col-span-1">
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[180px]')}
            value={expiring}
            title={t('رخصة السير أو التأمين أو كارت التشغيل أو تصريح ميناء')}
            onChange={(e) => {
              setExpiring(e.target.value)
              setPage(1)
            }}
          >
            {EXPIRY_FILTER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>

      <RegisterTable
        tableClassName={hideCols({ 3: 'xl', 4: 'lg', 5: 'lg', 6: 'xl' })}
        columns={[
          { key: 'vehicle', label: t('المركبة') },
          { key: 'plate', label: t('اللوحة') },
          { key: 'type', label: t('النوع والحمولة') },
          { key: 'ownership', label: t('الملكية') },
          { key: 'carrier', label: t('شركة النقل') },
          { key: 'driver', label: t('السائق الافتراضي') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={
          !isLoading && vehicles.length > 0 ? (
            <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
          ) : null
        }
      >
              {isLoading ? (
                <RegisterSkeleton cols={8} />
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
                vehicles.map((vehicle) => {
                  const capacity = formatCapacity(vehicle.capacity_weight_kg)
                  const driver = vehicle.default_driver
                  return (
                    <RegisterRow key={vehicle.id}>
                      <RegisterCell>
                        <IdentityCell
                          title={vehicleTitle(vehicle)}
                          subtitle={vehicle.model_year ? String(vehicle.model_year) : null}
                          code={vehicle.vehicle_code}
                          avatarIcon={Truck}
                          inactive={!vehicle.is_active}
                          to={
                            hasPermission('transport-vehicles.show')
                              ? `/transport/vehicles/${vehicle.id}`
                              : undefined
                          }
                        />
                      </RegisterCell>
                      <RegisterCell>
                        <PlateBadge number={vehicle.plate_number} type={vehicle.plate_type} />
                      </RegisterCell>
                      <RegisterCell>
                        {vehicle.vehicle_type || capacity ? (
                          <MetaStack>
                            {vehicle.vehicle_type ? (
                              <MetaLine icon={Truck}>{vehicle.vehicle_type}</MetaLine>
                            ) : null}
                            {capacity ? (
                              <MetaLine icon={Weight} mono muted>
                                {capacity}
                              </MetaLine>
                            ) : null}
                          </MetaStack>
                        ) : (
                          <EmptyValue />
                        )}
                      </RegisterCell>
                      <RegisterCell>
                        <RegisterTag
                          tone={vehicle.ownership_type === 'company' ? 'navy' : 'neutral'}
                          icon={vehicle.ownership_type === 'company' ? Building2 : Handshake}
                        >
                          {getTransportVehicleOwnershipLabel(vehicle.ownership_type)}
                        </RegisterTag>
                      </RegisterCell>
                      <RegisterCell>
                        {vehicle.carrier ? (
                          <RelatedLink
                            to={`/transport/carriers/${vehicle.carrier.id}`}
                            permission="transport-carriers.show"
                            icon={Building2}
                          >
                            {vehicle.carrier.name_ar}
                          </RelatedLink>
                        ) : (
                          <EmptyValue />
                        )}
                      </RegisterCell>
                      <RegisterCell>
                        {driver ? (
                          <div className="flex items-center gap-2">
                            <RegisterAvatar
                              size="sm"
                              name={formatVehicleDefaultDriverName(driver)}
                              muted={driver.is_active === false}
                            />
                            <div className="min-w-0 leading-tight">
                              <span className="block max-w-[160px] truncate text-[13px] font-medium text-navy-900">
                                {formatVehicleDefaultDriverName(driver)}
                              </span>
                              {driver.phone ? (
                                <span dir="ltr" className="font-mono text-[11.5px] text-brand-steel">
                                  {driver.phone}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-navy-300">{t('غير محدد')}</span>
                        )}
                      </RegisterCell>
                      <RegisterCell>
                        <StatusPill isActive={vehicle.is_active} />
                      </RegisterCell>
                      <RegisterCell actions>
                        <RegisterRowActions
                          id={vehicle.id}
                          basePath="/transport/vehicles"
                          name={vehicle.vehicle_code}
                          isActive={vehicle.is_active}
                          showPermission="transport-vehicles.show"
                          updatePermission="transport-vehicles.update"
                          destroyPermission="transport-vehicles.destroy"
                          onToggleStatus={() =>
                            handleToggleActive(vehicle.id, vehicle.vehicle_code, vehicle.is_active)
                          }
                          onDelete={() => handleDelete(vehicle.id, formatVehiclePlate(vehicle))}
                        />
                      </RegisterCell>
                    </RegisterRow>
                  )
                })
              )}
      </RegisterTable>
    </TransportListPageLayout>
  )
}
