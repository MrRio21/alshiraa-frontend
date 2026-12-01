import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Anchor, CreditCard, IdCard, Phone, Plus, Truck, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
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
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '@/features/transport/components/shared/TransportListFilters'
import { useDeleteHrDriver, useHrDrivers } from '../hooks/useHr'
import { EmployeeStatusPill } from './EmployeeStatusPill'
import {
  EMPLOYEE_STATUS_OPTIONS,
  EXPIRY_FILTER_OPTIONS,
  formatSalary,
  getCompensationLabel,
} from '../utils/hrEnums'
import type { DriverPortPermit, EmployeeStatus } from '../types/hr.types'
import { t } from '@/i18n/t'

/** The permit closest to expiry, shown as the row's permit summary. */
function nearestPermit(permits: DriverPortPermit[]): DriverPortPermit | null {
  return [...permits].sort((a, b) => a.expiry_date.localeCompare(b.expiry_date))[0] ?? null
}

export function HrDriversListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [expiring, setExpiring] = useState('')

  const { data, isLoading, error } = useHrDrivers({
    page,
    per_page: 10,
    search: search || undefined,
    status: (status || undefined) as EmployeeStatus | undefined,
    expiring_within_days: expiring ? Number(expiring) : undefined,
  })
  const { mutate: deleteDriver } = useDeleteHrDriver()
  const drivers = getPaginatedItems(data)
  const total = getTotalCount(data)

  const chips = [
    status ? { key: 'status', label: t(EMPLOYEE_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? '') } : null,
    expiring ? { key: 'expiring', label: t(EXPIRY_FILTER_OPTIONS.find((o) => o.value === expiring)?.label ?? '') } : null,
  ].filter((c): c is { key: string; label: string } => Boolean(c))

  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('السائقين')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('سائقو الشركة: بيانات الموظف والكارت وتصاريح الموانئ —')} {total} {t('سجل')}
          </p>
        </div>
        <Can permission="hr-drivers.store">
          <Link to="/hr/drivers/create">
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
        searchPlaceholder={t('بحث بالاسم أو الرقم الوظيفي أو الإقامة...')}
        chips={chips}
        onClearChip={(key) => {
          if (key === 'status') setStatus('')
          else setExpiring('')
          setPage(1)
        }}
        onReset={() => {
          setStatus('')
          setExpiring('')
          setPage(1)
        }}
        panelId="hr-drivers-filters"
      >
        <TransportFilterField label={t('الحالة')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[160px]')}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="">{t('الكل')}</option>
            {EMPLOYEE_STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
        <TransportFilterField label={t('المستندات')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[180px]')}
            value={expiring}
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
        tableClassName={hideCols({ 2: 'lg', 4: 'xl' })}
        columns={[
          { key: 'driver', label: t('السائق') },
          { key: 'pay', label: t('طريقة الحساب') },
          { key: 'contact', label: t('الجوال والإقامة') },
          { key: 'card', label: t('كارت السائق') },
          { key: 'permits', label: t('تصاريح الموانئ') },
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
            title={t('لا يوجد سائقين')}
            description={t('أضف سائقاً جديداً للبدء')}
            icon={Truck}
            colSpan={7}
            action={
              hasPermission('hr-drivers.store')
                ? { label: t('إضافة سائق'), onClick: () => navigate('/hr/drivers/create') }
                : undefined
            }
          />
        ) : (
          drivers.map((record) => {
            const driver = record.driver
            const permits = driver?.port_permits ?? []
            const nearest = nearestPermit(permits)
            return (
              <RegisterRow key={record.id}>
                <RegisterCell>
                  <IdentityCell
                    title={record.name_ar}
                    subtitle={record.name_en}
                    code={driver?.driver_code ?? record.employee_number}
                    avatarName={record.name_ar}
                    inactive={record.status !== 'active'}
                    to={hasPermission('hr-drivers.update') ? `/hr/drivers/${record.id}/edit` : undefined}
                  />
                </RegisterCell>
                <RegisterCell>
                  <MetaStack>
                    <RegisterTag tone="navy" icon={Wallet}>
                      {getCompensationLabel(driver?.compensation_type)}
                    </RegisterTag>
                    {record.basic_salary ? (
                      <span dir="ltr" className="font-mono text-[11.5px] text-brand-steel">
                        {formatSalary(record.basic_salary, record.currency_code)}
                      </span>
                    ) : null}
                  </MetaStack>
                </RegisterCell>
                <RegisterCell>
                  <MetaStack>
                    <MetaLine icon={Phone} mono>
                      {record.phone}
                    </MetaLine>
                    <MetaLine icon={IdCard} mono muted>
                      {record.iqama_number}
                    </MetaLine>
                    <ExpiryBadge date={record.iqama_expiry_date} />
                  </MetaStack>
                </RegisterCell>
                <RegisterCell>
                  {driver?.driver_card_number || driver?.driver_card_expiry_date ? (
                    <div className="flex flex-col gap-1">
                      {driver?.driver_card_number ? (
                        <MetaLine icon={CreditCard} mono>
                          {driver.driver_card_number}
                        </MetaLine>
                      ) : null}
                      <ExpiryBadge date={driver?.driver_card_expiry_date} />
                    </div>
                  ) : (
                    <EmptyValue />
                  )}
                </RegisterCell>
                <RegisterCell>
                  {nearest ? (
                    <div className="flex flex-col gap-1">
                      <MetaLine icon={Anchor}>
                        {permits.length} {t('ميناء')}
                      </MetaLine>
                      <span className="text-[11px] text-slate-500">{nearest.port?.name}</span>
                      <ExpiryBadge date={nearest.expiry_date} />
                    </div>
                  ) : (
                    <EmptyValue />
                  )}
                </RegisterCell>
                <RegisterCell>
                  <EmployeeStatusPill status={record.status} />
                </RegisterCell>
                <RegisterCell actions>
                  <RegisterRowActions
                    id={record.id}
                    basePath="/hr/drivers"
                    name={record.name_ar}
                    isActive={record.status === 'active'}
                    showPermission="hr-drivers.show"
                    updatePermission="hr-drivers.update"
                    destroyPermission="hr-drivers.destroy"
                    onDelete={() => {
                      if (confirm(`${t('هل أنت متأكد من حذف السائق')} "${record.name_ar}"؟`)) deleteDriver(record.id)
                    }}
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
