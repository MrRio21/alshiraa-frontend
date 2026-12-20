import { useState } from 'react'
import { Users, Building2, Handshake, IdCard, Phone } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
import {
  useTransportDrivers,
  useUpdateTransportDriver,
  useDeleteTransportDriver,
} from '../../hooks/useTransportDrivers'
import { useTransportCarriers } from '../../hooks/useTransportCarriers'
import {
  EmptyValue,
  ExpiryBadge,
  IdentityCell,
  MetaLine,
  MetaStack,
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
  TRANSPORT_DRIVER_TYPE_OPTIONS,
  TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS,
  getTransportDriverTypeLabel,
} from '../../utils/transportEnums'
import { EXPIRY_FILTER_OPTIONS } from '@/features/hr/utils/hrEnums'
import type { TransportDriverType } from '../../types/transportDriver.types'
import { t } from '@/i18n/t'

export function DriversListPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [driverType, setDriverType] = useState<string>('')
  const [status, setStatus] = useState<string>('all')
  const [carrierId, setCarrierId] = useState<string>('')
  const [expiring, setExpiring] = useState<string>('')

  const { data: carriersData } = useTransportCarriers({ per_page: 200, status: 'active' })
  const carriers = getPaginatedItems(carriersData)

  const { data, isLoading, error } = useTransportDrivers({
    page,
    per_page: 10,
    search: search || undefined,
    driver_type: driverType === '' ? undefined : (driverType as TransportDriverType),
    status: status || 'all',
    carrier_id: carrierId === '' ? undefined : Number(carrierId),
    expiring_within_days: expiring === '' ? undefined : Number(expiring),
  })
  const { mutate: updateDriver } = useUpdateTransportDriver()
  const { mutate: deleteDriver } = useDeleteTransportDriver()

  const drivers = getPaginatedItems(data)
  const total = getTotalCount(data)
  const typeLabel = TRANSPORT_DRIVER_TYPE_OPTIONS.find((option) => option.value === driverType)?.label
  const statusLabel = TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const carrierLabel = carriers.find((carrier) => String(carrier.id) === carrierId)?.name_ar
  const expiringLabel = EXPIRY_FILTER_OPTIONS.find((option) => option.value === expiring)?.label
  const filterChips = [
    driverType && typeLabel ? { key: 'driverType', label: typeLabel } : null,
    status !== 'all' && statusLabel ? { key: 'status', label: statusLabel } : null,
    carrierId && carrierLabel ? { key: 'carrierId', label: carrierLabel } : null,
    expiring && expiringLabel ? { key: 'expiring', label: t(expiringLabel) } : null,
  ].filter((chip): chip is { key: string; label: string } => Boolean(chip))

  function clearFilter(key: string) {
    if (key === 'driverType') setDriverType('')
    else if (key === 'status') setStatus('all')
    else if (key === 'carrierId') setCarrierId('')
    else if (key === 'expiring') setExpiring('')
    setPage(1)
  }

  function resetFilters() {
    setDriverType('')
    setStatus('all')
    setCarrierId('')
    setExpiring('')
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
        <TransportFilterField label={t('المستندات')} className="col-span-2 sm:col-span-1">
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[180px]')}
            value={expiring}
            title={t('الرخصة أو كارت التشغيل أو تصريح ميناء')}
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
        tableClassName={hideCols({ 2: 'lg', 3: 'lg', 4: 'xl' })}
        columns={[
          { key: 'driver', label: t('السائق') },
          { key: 'type', label: t('النوع') },
          { key: 'carrier', label: t('شركة النقل') },
          { key: 'contact', label: t('التواصل والهوية') },
          { key: 'license', label: t('الرخصة وكارت التشغيل') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={
          !isLoading && drivers.length > 0 ? (
            <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
          ) : null
        }
      >
              {isLoading ? (
                <RegisterSkeleton cols={7} />
              ) : drivers.length === 0 ? (
                <EmptyState
                  title={t('لا يوجد سائقون')}
                  icon={Users}
                  colSpan={7}
                />
              ) : (
                drivers.map((driver) => (
                  <RegisterRow key={driver.id}>
                    <RegisterCell>
                      <IdentityCell
                        title={driver.name_ar}
                        subtitle={driver.name_en}
                        code={driver.driver_code}
                        avatarName={driver.name_ar}
                        inactive={!driver.is_active}
                        to={
                          hasPermission('transport-drivers.show')
                            ? `/transport/drivers/${driver.id}`
                            : undefined
                        }
                      />
                    </RegisterCell>
                    <RegisterCell>
                      <RegisterTag
                        tone={driver.driver_type === 'company' ? 'navy' : 'neutral'}
                        icon={driver.driver_type === 'company' ? Building2 : Handshake}
                      >
                        {getTransportDriverTypeLabel(driver.driver_type)}
                      </RegisterTag>
                    </RegisterCell>
                    <RegisterCell>
                      {driver.carrier ? (
                        <RelatedLink
                          to={`/transport/carriers/${driver.carrier.id}`}
                          permission="transport-carriers.show"
                          icon={Building2}
                        >
                          {driver.carrier.name_ar}
                        </RelatedLink>
                      ) : (
                        <EmptyValue />
                      )}
                    </RegisterCell>
                    <RegisterCell>
                      {driver.phone || driver.identity_number ? (
                        <MetaStack>
                          {driver.phone ? (
                            <MetaLine icon={Phone} mono>
                              {driver.phone}
                            </MetaLine>
                          ) : null}
                          {driver.identity_number ? (
                            <MetaLine icon={IdCard} mono muted>
                              {driver.identity_number}
                            </MetaLine>
                          ) : null}
                        </MetaStack>
                      ) : (
                        <EmptyValue />
                      )}
                    </RegisterCell>
                    <RegisterCell>
                      <div className="flex flex-col gap-1">
                        {driver.license_number ? (
                          <span dir="ltr" className="font-mono text-[11.5px] text-brand-steel">
                            {driver.license_number}
                          </span>
                        ) : null}
                        <ExpiryBadge date={driver.license_expiry_date} />
                        {driver.driver_card_expiry_date ? (
                          <span className="flex items-center gap-1 text-[11px] text-slate-500">
                            {t('كارت التشغيل')}: <ExpiryBadge date={driver.driver_card_expiry_date} />
                          </span>
                        ) : null}
                      </div>
                    </RegisterCell>
                    <RegisterCell>
                      <StatusPill isActive={driver.is_active} />
                    </RegisterCell>
                    <RegisterCell actions>
                      <RegisterRowActions
                        id={driver.id}
                        basePath="/transport/drivers"
                        name={driver.name_ar}
                        isActive={driver.is_active}
                        showPermission="transport-drivers.show"
                        updatePermission="transport-drivers.update"
                        destroyPermission="transport-drivers.destroy"
                        onToggleStatus={driver.is_managed_by_hr ? undefined : () =>
                          handleToggleActive(driver.id, driver.name_ar, driver.is_active)
                        }
                        onDelete={driver.is_managed_by_hr ? undefined : () => handleDelete(driver.id, driver.name_ar)}
                      />
                    </RegisterCell>
                  </RegisterRow>
                ))
              )}
      </RegisterTable>
    </TransportListPageLayout>
  )
}
