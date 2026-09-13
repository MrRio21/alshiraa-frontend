import type { AccessControlOverviewResponse } from '../../types/accessControl.type'
import type { AccessControlFilterState } from '../../utils/accessControlFilters'
import { formatGeneratedAt } from '../../utils/aging'
import { ManagementSkeleton } from '../shared/ManagementState'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

function Metric({
  label,
  value,
  emphasis = 'secondary',
  onClick,
}: {
  label: string
  value: number
  emphasis?: 'primary' | 'secondary'
  onClick?: () => void
}) {
  const content = (
    <div className={emphasis === 'primary' ? 'min-w-[7rem]' : ''}>
      <p
        className={
          emphasis === 'primary'
            ? 'text-3xl font-bold tabular-nums text-navy-900'
            : 'text-lg font-semibold tabular-nums text-slate-800'
        }
      >
        {value.toLocaleString(getDateLocale())}
      </p>
      <p className="mt-0.5 text-xs text-slate-500">{label}</p>
    </div>
  )

  if (!onClick) return content
  return (
    <button type="button" onClick={onClick} className="rounded-lg text-start hover:bg-slate-50">
      {content}
    </button>
  )
}

interface AccessOverviewProps {
  data?: AccessControlOverviewResponse
  isLoading: boolean
  onFilter: (partial: Partial<AccessControlFilterState>) => void
}

export function AccessOverview({ data, isLoading, onFilter }: AccessOverviewProps) {
  if (isLoading || !data) {
    return <ManagementSkeleton rows={2} />
  }

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-end gap-8">
        <Metric label={t('المستخدمون النشطون')} value={data.users.total_active} emphasis="primary" />
        <Metric
          label={t('المستخدمون ذوو الصلاحيات الإدارية')}
          value={data.privileged_roles.users_with_privileged_roles}
          emphasis="primary"
          onClick={() => onFilter({ privileged_only: '1', page: 1 })}
        />
        <Metric
          label={t('مستخدمون يحتاجون مراجعة')}
          value={data.warnings.users_with_access_warnings}
          emphasis="primary"
          onClick={() => onFilter({ has_access_warnings: '1', page: 1 })}
        />
        <Metric
          label={t('مستخدمون لديهم صلاحيات مباشرة')}
          value={data.users.with_direct_permissions}
          onClick={() => onFilter({ has_direct_permissions: '1', page: 1 })}
        />
        <Metric
          label={t('مستخدمون غير نشطين وما زالت لديهم معاملات')}
          value={data.warnings.inactive_users_with_assignments}
          onClick={() => onFilter({ status: 'inactive', has_access_warnings: '1', page: 1 })}
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
        <span>
          
          {t('بدون دور')}{' '}
          <strong className="tabular-nums text-slate-800">
            {data.users.without_roles.toLocaleString(getDateLocale())}
          </strong>
        </span>
        <span>
          
          {t('موظفون بدون قسم')}{' '}
          <strong className="tabular-nums text-slate-800">
            {data.users.employees_without_department.toLocaleString(getDateLocale())}
          </strong>
        </span>
        <span>
          
          {t('مديرون')}{' '}
          <strong className="tabular-nums text-slate-800">
            {data.privileged_roles.managers.toLocaleString(getDateLocale())}
          </strong>
        </span>
        <span>
          
          {t('مديرو نظام')}{' '}
          <strong className="tabular-nums text-slate-800">
            {data.privileged_roles.admins.toLocaleString(getDateLocale())}
          </strong>
        </span>
        <span>
          
          {t('مديرو النظام الأعلى')}{' '}
          <strong className="tabular-nums text-slate-800">
            {data.privileged_roles.super_admins.toLocaleString(getDateLocale())}
          </strong>
        </span>
        <span>
          
          {t('مطورو النظام')}{' '}
          <strong className="tabular-nums text-slate-800">
            {data.privileged_roles.developers.toLocaleString(getDateLocale())}
          </strong>
        </span>
        <span>
          
          {t('أكثر من دور')}{' '}
          <strong className="tabular-nums text-slate-800">
            {data.users.with_multiple_roles.toLocaleString(getDateLocale())}
          </strong>
        </span>
      </div>
      <p className="mt-3 text-xs text-slate-400">{t('آخر تحديث')} {formatGeneratedAt(data.generated_at)}</p>
    </section>
  )
}
