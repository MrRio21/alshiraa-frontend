import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BadgeCheck, CalendarDays, IdCard, Phone, Plus, Truck, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
import {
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
import { useDeleteEmployee, useEmployees } from '../hooks/useHr'
import { JobTitleSelect } from './JobTitleSelect'
import { EMPLOYEE_STATUS_OPTIONS, EXPIRY_FILTER_OPTIONS, formatSalary } from '../utils/hrEnums'
import { EmployeeStatusPill } from './EmployeeStatusPill'
import type { EmployeeStatus } from '../types/hr.types'
import { t } from '@/i18n/t'

export function EmployeesListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<string>('')
  const [jobTitleId, setJobTitleId] = useState<number | null>(null)
  const [expiring, setExpiring] = useState('')

  const { data, isLoading, error } = useEmployees({
    page,
    per_page: 10,
    search: search || undefined,
    status: (status || undefined) as EmployeeStatus | undefined,
    job_title_id: jobTitleId ?? undefined,
    iqama_expiring_within_days: expiring ? Number(expiring) : undefined,
  })
  const { mutate: deleteEmployee } = useDeleteEmployee()
  const employees = getPaginatedItems(data)
  const total = getTotalCount(data)

  const chips = [
    status ? { key: 'status', label: t(EMPLOYEE_STATUS_OPTIONS.find((o) => o.value === status)?.label ?? '') } : null,
    expiring ? { key: 'expiring', label: `${t('الإقامة')}: ${t(EXPIRY_FILTER_OPTIONS.find((o) => o.value === expiring)?.label ?? '')}` } : null,
    jobTitleId ? { key: 'jobTitle', label: t('الصفة الوظيفية') } : null,
  ].filter((c): c is { key: string; label: string } => Boolean(c))

  function clearFilter(key: string) {
    if (key === 'status') setStatus('')
    else if (key === 'expiring') setExpiring('')
    else if (key === 'jobTitle') setJobTitleId(null)
    setPage(1)
  }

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
          <h1 className="text-xl font-bold text-slate-800">{t('الموظفين')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {t('سجل موظفي الشركة —')} {total} {t('سجل')}
          </p>
        </div>
        <Can permission="employees.store">
          <Link to="/hr/employees/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              {t('موظف جديد')}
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
        onClearChip={clearFilter}
        onReset={() => {
          setStatus('')
          setExpiring('')
          setJobTitleId(null)
          setPage(1)
        }}
        panelId="hr-employees-filters"
      >
        <TransportFilterField label={t('الصفة الوظيفية')}>
          <JobTitleSelect
            value={jobTitleId}
            onChange={(id) => {
              setJobTitleId(id)
              setPage(1)
            }}
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[180px]')}
          />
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
            <option value="">{t('الكل')}</option>
            {EMPLOYEE_STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {t(o.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
        <TransportFilterField label={t('انتهاء الإقامة')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[170px]')}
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
          { key: 'employee', label: t('الموظف') },
          { key: 'title', label: t('الصفة الوظيفية') },
          { key: 'contact', label: t('التواصل والتعيين') },
          { key: 'iqama', label: t('الإقامة') },
          { key: 'salary', label: t('الراتب') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={
          !isLoading && employees.length > 0 ? (
            <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
          ) : null
        }
      >
        {isLoading ? (
          <RegisterSkeleton cols={7} />
        ) : employees.length === 0 ? (
          <EmptyState
            title={t('لا يوجد موظفين')}
            description={t('أضف موظفاً جديداً للبدء')}
            icon={Users}
            colSpan={7}
            action={
              hasPermission('employees.store')
                ? { label: t('إضافة موظف'), onClick: () => navigate('/hr/employees/create') }
                : undefined
            }
          />
        ) : (
          employees.map((employee) => {
            // Drivers are edited from the drivers screen (employee + driver data together).
            const basePath = employee.is_driver ? '/hr/drivers' : '/hr/employees'
            return (
              <RegisterRow key={employee.id}>
                <RegisterCell>
                  <IdentityCell
                    title={employee.name_ar}
                    subtitle={employee.name_en}
                    code={employee.employee_number}
                    avatarName={employee.name_ar}
                    inactive={employee.status !== 'active'}
                    to={`${basePath}/${employee.id}/edit`}
                  />
                </RegisterCell>
                <RegisterCell>
                  <RegisterTag tone={employee.is_driver ? 'navy' : 'neutral'} icon={employee.is_driver ? Truck : BadgeCheck}>
                    {employee.job_title?.name ?? '—'}
                  </RegisterTag>
                </RegisterCell>
                <RegisterCell>
                  <MetaStack>
                    <MetaLine icon={Phone} mono>
                      {employee.phone}
                    </MetaLine>
                    <MetaLine icon={CalendarDays} mono muted>
                      {employee.hire_date}
                    </MetaLine>
                  </MetaStack>
                </RegisterCell>
                <RegisterCell>
                  <div className="flex flex-col gap-1">
                    <MetaLine icon={IdCard} mono>
                      {employee.iqama_number}
                    </MetaLine>
                    <ExpiryBadge date={employee.iqama_expiry_date} />
                  </div>
                </RegisterCell>
                <RegisterCell dir="ltr">
                  <span className="font-mono text-[12.5px] text-navy-800">
                    {formatSalary(employee.basic_salary, employee.currency_code)}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  <EmployeeStatusPill status={employee.status} />
                </RegisterCell>
                <RegisterCell actions>
                  <RegisterRowActions
                    id={employee.id}
                    basePath={basePath}
                    name={employee.name_ar}
                    isActive={employee.status === 'active'}
                    showPermission={employee.is_driver ? 'hr-drivers.show' : 'employees.show'}
                    updatePermission={employee.is_driver ? 'hr-drivers.update' : 'employees.update'}
                    destroyPermission={employee.is_driver ? undefined : 'employees.destroy'}
                    onDelete={
                      employee.is_driver
                        ? undefined
                        : () => {
                            if (confirm(`${t('هل أنت متأكد من حذف الموظف')} "${employee.name_ar}"؟`)) {
                              deleteEmployee(employee.id)
                            }
                          }
                    }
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
