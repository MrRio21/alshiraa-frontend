import type { AccessControlOverviewResponse } from '../../types/accessControl.type'
import type { AccessControlFilterState } from '../../utils/accessControlFilters'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface AccessAttentionItemsProps {
  data?: AccessControlOverviewResponse
  onFilter: (partial: Partial<AccessControlFilterState>) => void
}

function Chip({
  label,
  value,
  tone,
  onClick,
}: {
  label: string
  value: number
  tone: 'problem' | 'review' | 'info'
  onClick: () => void
}) {
  const toneClass =
    tone === 'problem'
      ? 'border-red-200 bg-red-50 text-red-800'
      : tone === 'review'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-slate-200 bg-slate-50 text-slate-700'

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-3 py-2 text-start ${toneClass}`}
    >
      <p className="text-lg font-semibold tabular-nums">{value.toLocaleString(getDateLocale())}</p>
      <p className="text-xs">{label}</p>
    </button>
  )
}

export function AccessAttentionItems({ data, onFilter }: AccessAttentionItemsProps) {
  if (!data) return null

  return (
    <section className="space-y-2">
      <div>
        <h2 className="text-sm font-semibold text-slate-800">{t('ما يحتاج متابعة')}</h2>
        <p className="text-xs text-slate-500">
          
          {t('فلتر المراجعة قد يشمل ملاحظات معلوماتية مثل الصلاحيات المباشرة، وليس المشكلات فقط')}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip
          label={t('يحتاجون مراجعة')}
          value={data.warnings.users_with_access_warnings}
          tone="review"
          onClick={() => onFilter({ has_access_warnings: '1', page: 1 })}
        />
        <Chip
          label={t('غير نشطين ولديهم معاملات')}
          value={data.warnings.inactive_users_with_assignments}
          tone="problem"
          onClick={() => onFilter({ status: 'inactive', has_access_warnings: '1', page: 1 })}
        />
        <Chip
          label={t('بدون دور')}
          value={data.users.without_roles}
          tone="review"
          onClick={() => onFilter({ has_access_warnings: '1', page: 1 })}
        />
        <Chip
          label={t('موظفون بدون قسم')}
          value={data.users.employees_without_department}
          tone="review"
          onClick={() => onFilter({ has_access_warnings: '1', user_type: 'employee', page: 1 })}
        />
        <Chip
          label={t('عدم توافق الدور والقسم')}
          value={data.warnings.users_with_department_role_mismatch}
          tone="review"
          onClick={() => onFilter({ has_access_warnings: '1', page: 1 })}
        />
        <Chip
          label={t('صلاحيات مباشرة')}
          value={data.users.with_direct_permissions}
          tone="info"
          onClick={() => onFilter({ has_direct_permissions: '1', page: 1 })}
        />
      </div>
    </section>
  )
}
