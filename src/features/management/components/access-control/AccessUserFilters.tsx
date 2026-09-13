import { useState } from 'react'
import { Filter, Search, X } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { DepartmentSelect } from '@/features/departments/components/DepartmentSelect'
import { useAccessControlRoleOptions } from '../../hooks/useAccessControlRoleOptions'
import {
  EMPTY_ACCESS_CONTROL_FILTERS,
  countActiveAccessFilters,
  hasAdvancedAccessFilters,
  type AccessControlFilterState,
} from '../../utils/accessControlFilters'
import { getRoleLabel } from '../../utils/accessControlLabels'
import { t } from '@/i18n/t'

interface AccessUserFiltersProps {
  filters: AccessControlFilterState
  onChange: (next: AccessControlFilterState) => void
}

export function AccessUserFilters({ filters, onChange }: AccessUserFiltersProps) {
  const [advancedOpen, setAdvancedOpen] = useState(hasAdvancedAccessFilters(filters))
  const roleOptions = useAccessControlRoleOptions()
  const activeCount = countActiveAccessFilters(filters)

  function patch(partial: Partial<AccessControlFilterState>) {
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
            placeholder={t('الاسم أو البريد الإلكتروني')}
            className="input pe-10"
          />
        </div>
        <select
          className="input w-full min-w-0 sm:w-auto sm:min-w-[8rem]"
          value={filters.status}
          onChange={(event) => patch({ status: event.target.value })}
        >
          <option value="">{t('كل الحالات')}</option>
          <option value="active">{t('نشط')}</option>
          <option value="inactive">{t('غير نشط')}</option>
        </select>
        <select
          className="input w-full min-w-0 sm:w-auto sm:min-w-[9rem]"
          value={filters.role}
          onChange={(event) => patch({ role: event.target.value })}
        >
          <option value="">{t('كل الأدوار')}</option>
          {roleOptions.map((role) => (
            <option key={role} value={role}>
              {getRoleLabel(role)}
            </option>
          ))}
        </select>
        <Can permission="departments.index">
          <DepartmentSelect
            value={filters.department_id ? Number(filters.department_id) : null}
            onChange={(id) => patch({ department_id: id ? String(id) : '' })}
            allowEmpty
            emptyLabel={t('كل الأقسام')}
            className="input w-full min-w-0 sm:w-auto sm:min-w-[9rem]"
          />
        </Can>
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
            onClick={() =>
              onChange({
                ...EMPTY_ACCESS_CONTROL_FILTERS,
                tab: filters.tab,
                compare_roles: filters.compare_roles,
              })
            }
          >
            <X className="h-3.5 w-3.5" />
            
            {t('مسح')}
          </button>
        )}
      </div>

      {advancedOpen && (
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 xl:grid-cols-4">
          <select
            className="input"
            value={filters.user_type}
            onChange={(event) => patch({ user_type: event.target.value })}
          >
            <option value="">{t('كل الأنواع')}</option>
            <option value="employee">{t('موظف')}</option>
            <option value="client">{t('عميل')}</option>
          </select>
          <select
            className="input"
            value={filters.has_direct_permissions}
            onChange={(event) => patch({ has_direct_permissions: event.target.value })}
          >
            <option value="">{t('الصلاحيات المباشرة: الكل')}</option>
            <option value="1">{t('لديه صلاحيات مباشرة')}</option>
            <option value="0">{t('بدون صلاحيات مباشرة')}</option>
          </select>
          <select
            className="input"
            value={filters.privileged_only}
            onChange={(event) => patch({ privileged_only: event.target.value })}
          >
            <option value="">{t('كل الحسابات')}</option>
            <option value="1">{t('وصول إداري فقط')}</option>
          </select>
          <div>
            <select
              className="input"
              value={filters.has_access_warnings}
              onChange={(event) => patch({ has_access_warnings: event.target.value })}
            >
              <option value="">{t('كل حالات المراجعة')}</option>
              <option value="1">{t('يحتاج إلى مراجعة')}</option>
            </select>
            <p className="mt-1 text-[11px] text-slate-400">
              
              {t('قد يشمل هذا الفلتر ملاحظات معلوماتية مثل الصلاحيات المباشرة')}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
