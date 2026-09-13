import { useState } from 'react'
import { Filter, Search, X } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { useUsers } from '@/features/users/hooks/useUsers'
import { getPaginatedItems } from '@/lib/normalizePagination'
import {
  AUDIT_ACTIONS,
  AUDIT_CATEGORIES,
  AUDIT_ENTITY_TYPES,
  AUDIT_MODULES,
  AUDIT_SEVERITIES,
} from '../../types/audit.type'
import {
  AUDIT_DATE_PRESETS,
  EMPTY_AUDIT_FILTERS,
  auditDateRangeForPreset,
  countActiveAuditFilters,
  hasAdvancedAuditFilters,
  isPrivilegedRoleAction,
  isSensitiveSeverityFilter,
  type AuditFilterState,
} from '../../utils/auditFilters'
import {
  getAuditActionLabel,
  getAuditCategoryLabel,
  getAuditEntityLabel,
  getAuditModuleLabel,
  getAuditSeverityLabel,
} from '../../utils/auditLabels'
import { t } from '@/i18n/t'

interface AuditFiltersProps {
  filters: AuditFilterState
  onChange: (next: AuditFilterState) => void
}

function ActorFilter({
  value,
  onChange,
}: {
  value: string
  onChange: (id: string) => void
}) {
  const { data, isLoading } = useUsers(
    { user_type: 'employee', per_page: 100 },
    { skipGlobalErrorHandler: true }
  )
  const users = getPaginatedItems(data)

  return (
    <select
      className="input"
      value={value}
      disabled={isLoading}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{t('كل المستخدمين')}</option>
      {users.map((user) => (
        <option key={user.id} value={String(user.id)}>
          {user.name}
        </option>
      ))}
    </select>
  )
}

export function AuditFilters({ filters, onChange }: AuditFiltersProps) {
  const [advancedOpen, setAdvancedOpen] = useState(hasAdvancedAuditFilters(filters))
  const activeCount = countActiveAuditFilters(filters)

  function patch(partial: Partial<AuditFilterState>) {
    onChange({ ...filters, ...partial, page: 1 })
  }

  function applyDatePreset(preset: string) {
    if (preset === 'custom') {
      patch({ date_preset: 'custom' })
      return
    }
    const range = auditDateRangeForPreset(preset)
    patch({ date_preset: preset, date_from: range.date_from, date_to: range.date_to })
  }

  return (
    <div className="card space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full min-w-0 flex-1">
          <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={filters.search}
            onChange={(event) => patch({ search: event.target.value })}
            placeholder={t('بحث بالعنصر أو رقم السجل أو السبب')}
            className="input pe-10"
          />
        </div>
        <select
          className="input w-full min-w-0 sm:w-auto sm:min-w-[8rem]"
          value={filters.severity}
          onChange={(event) => patch({ severity: event.target.value })}
        >
          <option value="">{t('كل الأهمية')}</option>
          {AUDIT_SEVERITIES.map((severity) => (
            <option key={severity} value={severity}>
              {getAuditSeverityLabel(severity)}
            </option>
          ))}
        </select>
        <select
          className="input w-full min-w-0 sm:w-auto sm:min-w-[8rem]"
          value={filters.category}
          onChange={(event) => patch({ category: event.target.value })}
        >
          <option value="">{t('كل الفئات')}</option>
          {AUDIT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {getAuditCategoryLabel(category)}
            </option>
          ))}
        </select>
        <select
          className="input w-full min-w-0 sm:w-auto sm:min-w-[8rem]"
          value={filters.date_preset}
          onChange={(event) => applyDatePreset(event.target.value)}
        >
          {AUDIT_DATE_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {t(preset.label)}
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
            onClick={() => onChange({ ...EMPTY_AUDIT_FILTERS })}
          >
            <X className="h-3.5 w-3.5" />
            
            {t('مسح')}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500">{t('اختصارات')}</span>
        <button
          type="button"
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
            isSensitiveSeverityFilter(filters.severity)
              ? 'border-navy-200 bg-navy-50 text-navy-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
          onClick={() =>
            patch({
              severity: isSensitiveSeverityFilter(filters.severity) ? '' : 'critical',
            })
          }
        >
          
          {t('إجراءات حساسة')}
        </button>
        {isSensitiveSeverityFilter(filters.severity) && (
          <>
            <button
              type="button"
              className={`rounded-lg border px-2.5 py-1 text-xs ${
                filters.severity === 'critical'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
              onClick={() => patch({ severity: 'critical' })}
            >
              
              {t('حرج')}
            </button>
            <button
              type="button"
              className={`rounded-lg border px-2.5 py-1 text-xs ${
                filters.severity === 'high'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
              onClick={() => patch({ severity: 'high' })}
            >
              
              {t('مرتفع')}
            </button>
          </>
        )}
        <button
          type="button"
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
            isPrivilegedRoleAction(filters.action)
              ? 'border-navy-200 bg-navy-50 text-navy-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
          onClick={() =>
            patch({
              action: isPrivilegedRoleAction(filters.action) ? '' : 'ROLE_PRIVILEGED_ASSIGNED',
            })
          }
        >
          
          {t('تغييرات الأدوار الإدارية')}
        </button>
        {isPrivilegedRoleAction(filters.action) && (
          <>
            <button
              type="button"
              className={`rounded-lg border px-2.5 py-1 text-xs ${
                filters.action === 'ROLE_PRIVILEGED_ASSIGNED'
                  ? 'border-navy-200 bg-navy-50 text-navy-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
              onClick={() => patch({ action: 'ROLE_PRIVILEGED_ASSIGNED' })}
            >
              
              {t('منح')}
            </button>
            <button
              type="button"
              className={`rounded-lg border px-2.5 py-1 text-xs ${
                filters.action === 'ROLE_PRIVILEGED_REMOVED'
                  ? 'border-navy-200 bg-navy-50 text-navy-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
              onClick={() => patch({ action: 'ROLE_PRIVILEGED_REMOVED' })}
            >
              
              {t('سحب')}
            </button>
          </>
        )}
      </div>

      {filters.date_preset === 'custom' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-slate-500">
            
            {t('من تاريخ')}
            <input
              type="date"
              dir="ltr"
              className="input"
              value={filters.date_from}
              onChange={(event) => patch({ date_from: event.target.value, date_preset: 'custom' })}
            />
          </label>
          <label className="space-y-1 text-xs text-slate-500">
            
            {t('إلى تاريخ')}
            <input
              type="date"
              dir="ltr"
              className="input"
              value={filters.date_to}
              onChange={(event) => patch({ date_to: event.target.value, date_preset: 'custom' })}
            />
          </label>
        </div>
      )}

      {advancedOpen && (
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 xl:grid-cols-3">
          <Can
            permission="users.index"
            fallback={
              <input
                className="input"
                inputMode="numeric"
                placeholder={t('رقم المستخدم المنفّذ')}
                value={filters.actor_id}
                onChange={(event) => patch({ actor_id: event.target.value.replace(/\D/g, '') })}
              />
            }
          >
            <ActorFilter value={filters.actor_id} onChange={(actor_id) => patch({ actor_id })} />
          </Can>
          <select
            className="input"
            value={filters.action}
            onChange={(event) => patch({ action: event.target.value })}
          >
            <option value="">{t('كل الإجراءات')}</option>
            {AUDIT_ACTIONS.map((action) => (
              <option key={action} value={action}>
                {getAuditActionLabel(action)}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={filters.module}
            onChange={(event) => patch({ module: event.target.value })}
          >
            <option value="">{t('كل الوحدات')}</option>
            {AUDIT_MODULES.map((module) => (
              <option key={module} value={module}>
                {getAuditModuleLabel(module)}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={filters.entity_type}
            onChange={(event) => patch({ entity_type: event.target.value })}
          >
            <option value="">{t('كل أنواع العناصر')}</option>
            {AUDIT_ENTITY_TYPES.map((entity) => (
              <option key={entity} value={entity}>
                {getAuditEntityLabel(entity)}
              </option>
            ))}
          </select>
          <input
            className="input"
            inputMode="numeric"
            placeholder={t('رقم الشحنة')}
            value={filters.shipment_id}
            onChange={(event) => patch({ shipment_id: event.target.value.replace(/\D/g, '') })}
          />
          <input
            className="input"
            inputMode="numeric"
            placeholder={t('رقم المستخدم المتأثر')}
            value={filters.user_id}
            onChange={(event) => patch({ user_id: event.target.value.replace(/\D/g, '') })}
          />
        </div>
      )}
    </div>
  )
}
