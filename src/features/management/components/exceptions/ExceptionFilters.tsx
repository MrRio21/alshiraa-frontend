import { useState } from 'react'
import { Filter, Search, X } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { DepartmentSelect } from '@/features/departments/components/DepartmentSelect'
import { EmployeeUserSelect } from '@/features/shipments/components/shared/EmployeeUserSelect'
import {
  MANAGEMENT_EXCEPTION_CATEGORIES,
  MANAGEMENT_EXCEPTION_SEVERITIES,
  SHIPMENT_STAGES,
} from '../../types/management.type'
import {
  AGE_RANGE_PRESETS,
  EMPTY_EXCEPTION_FILTERS,
  countActiveExceptionFilters,
  hasAdvancedExceptionFilters,
  type ExceptionFilterState,
} from '../../utils/exceptionFilters'
import { getCategoryLabel, getSeverityLabel, getStageLabel } from '../../utils/managementLabels'
import { t } from '@/i18n/t'

interface ExceptionFiltersProps {
  filters: ExceptionFilterState
  onChange: (next: ExceptionFilterState) => void
}

export function ExceptionFilters({ filters, onChange }: ExceptionFiltersProps) {
  const [advancedOpen, setAdvancedOpen] = useState(hasAdvancedExceptionFilters(filters))
  const activeCount = countActiveExceptionFilters(filters)

  function patch(partial: Partial<ExceptionFilterState>) {
    onChange({ ...filters, ...partial, page: 1 })
  }

  return (
    <div className="card space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full min-w-0 flex-1">
          <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={filters.search}
            onChange={(event) => patch({ search: event.target.value })}
            placeholder={t('رقم المعاملة أو البوليصة أو البيان')}
            className="input pe-10"
          />
        </div>
        <select
          className="input w-full min-w-0 sm:w-auto sm:min-w-[8rem]"
          value={filters.severity}
          onChange={(event) => patch({ severity: event.target.value })}
        >
          <option value="">{t('كل الخطورة')}</option>
          {MANAGEMENT_EXCEPTION_SEVERITIES.map((severity) => (
            <option key={severity} value={severity}>
              {getSeverityLabel(severity)}
            </option>
          ))}
        </select>
        <select
          className="input w-full min-w-0 sm:w-auto sm:min-w-[8rem]"
          value={filters.stage}
          onChange={(event) => patch({ stage: event.target.value })}
        >
          <option value="">{t('كل المراحل')}</option>
          {SHIPMENT_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {getStageLabel(stage)}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={() => setAdvancedOpen((open) => !open)}
        >
          <Filter className="h-3.5 w-3.5" />
          
          {t('فلاتر إضافية')}
          {activeCount > 0 && (
            <span className="rounded-full bg-navy-100 px-1.5 text-[10px] text-navy-800">
              {activeCount}
            </span>
          )}
        </button>
        {activeCount > 0 && (
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => onChange({ ...EMPTY_EXCEPTION_FILTERS })}
          >
            <X className="h-3.5 w-3.5" />
            
            {t('مسح')}
          </button>
        )}
      </div>

      {advancedOpen && (
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 xl:grid-cols-5">
          <select
            className="input"
            value={filters.category}
            onChange={(event) => patch({ category: event.target.value })}
          >
            <option value="">{t('كل الفئات')}</option>
            {MANAGEMENT_EXCEPTION_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {getCategoryLabel(category)}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={filters.age_range}
            onChange={(event) => patch({ age_range: event.target.value })}
          >
            {AGE_RANGE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {t(preset.label)}
              </option>
            ))}
          </select>
          <Can permission="users.index">
            <EmployeeUserSelect
              value={filters.assignee_id ? Number(filters.assignee_id) : null}
              onChange={(id) => patch({ assignee_id: id ? String(id) : '' })}
              skipGlobalErrorHandler
              className="input"
            />
          </Can>
          <Can permission="departments.index">
            <DepartmentSelect
              value={filters.department_id ? Number(filters.department_id) : null}
              onChange={(id) => patch({ department_id: id ? String(id) : '' })}
              allowEmpty
              emptyLabel={t('كل الأقسام')}
            />
          </Can>
          <Can permission="clients.index">
            <ClientSelect
              value={filters.client_id ? Number(filters.client_id) : null}
              onChange={(id) => patch({ client_id: id ? String(id) : '' })}
              emptyLabel={t('كل العملاء')}
            />
          </Can>
        </div>
      )}
    </div>
  )
}
