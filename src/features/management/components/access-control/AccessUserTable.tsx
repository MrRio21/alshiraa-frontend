import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { hideCols } from '@/components/shared/listTableVisibility'
import type { AccessControlUserListItem } from '../../types/accessControl.type'
import {
  getDepartmentDisplay,
  getUserStatusLabel,
  getUserTypeLabel,
} from '../../utils/accessControlLabels'
import { getUserAccessPath } from '../../utils/accessControlWarnings'
import { AccessReviewStatus } from './AccessReviewStatus'
import { AccessRoleBadges } from './AccessRoleBadges'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface AccessUserTableProps {
  items: AccessControlUserListItem[]
  isLoading: boolean
}

export function AccessUserTable({ items, isLoading }: AccessUserTableProps) {
  return (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className={`w-full table-sticky-actions ${hideCols({ 2: 'lg', 4: 'lg', 5: 'xl', 6: 'xl', 7: 'xl', 8: 'lg' })}`}>
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">{t('المستخدم')}</th>
              <th className="table-header-cell">{t('النوع')}</th>
              <th className="table-header-cell">{t('الحالة')}</th>
              <th className="table-header-cell">{t('القسم')}</th>
              <th className="table-header-cell">{t('الأدوار')}</th>
              <th className="table-header-cell">{t('الصلاحيات المباشرة')}</th>
              <th className="table-header-cell">{t('الصلاحيات الفعلية')}</th>
              <th className="table-header-cell">{t('الوصول الإداري')}</th>
              <th className="table-header-cell">{t('حالة المراجعة')}</th>
              <th className="table-header-cell">{t('إجراء')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableSkeleton rows={8} cols={10} />
            ) : items.length === 0 ? (
              <EmptyState
                title={t('لا توجد حسابات مطابقة للفلاتر الحالية')}
                description={t('عدّل الفلاتر أو امسحها لعرض حسابات أخرى')}
                colSpan={10}
              />
            ) : (
              items.map((user) => {
                const hasMissingDepartmentWarning = user.access_warnings.some(
                  (warning) => warning.code === 'EMPLOYEE_WITHOUT_DEPARTMENT'
                )
                return (
                  <tr key={user.id} className="table-row">
                    <td className="table-cell">
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-800">{user.name}</span>
                        <span className="text-xs text-slate-400" dir="ltr">
                          {user.email}
                        </span>
                      </div>
                    </td>
                    <td className="table-cell">{getUserTypeLabel(user.user_type)}</td>
                    <td className="table-cell">
                      <StatusBadge
                        variant={user.status === 1 ? 'success' : 'neutral'}
                        label={getUserStatusLabel(user.status)}
                      />
                    </td>
                    <td className="table-cell whitespace-normal">
                      {getDepartmentDisplay(user.department, {
                        isSystemAccount: user.is_system_account,
                        hasMissingDepartmentWarning,
                      })}
                    </td>
                    <td className="table-cell">
                      <AccessRoleBadges roles={user.roles} />
                    </td>
                    <td className="table-cell tabular-nums">
                      {user.direct_permission_count.toLocaleString(getDateLocale())}
                    </td>
                    <td className="table-cell">
                      {user.permission_bypass ? (
                        <span className="text-xs font-medium text-cyan-800">{t('تجاوز شامل')}</span>
                      ) : (
                        <span className="tabular-nums">
                          {user.effective_permission_count.toLocaleString(getDateLocale())}
                        </span>
                      )}
                    </td>
                    <td className="table-cell">
                      {user.privileged ? (
                        <span className="rounded-md bg-navy-50 px-1.5 py-0.5 text-[11px] font-medium text-navy-800">
                          
                          {t('وصول إداري')}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <AccessReviewStatus warnings={user.access_warnings} />
                    </td>
                    <td className="table-cell">
                      <Link
                        to={getUserAccessPath(user.id)}
                        className="text-sm font-medium text-navy-700 hover:underline"
                      >
                        
                        {t('عرض الوصول')}
                      </Link>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
