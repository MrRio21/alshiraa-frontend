import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { MANAGEMENT_AUDIT_VIEW } from '../../constants/permissions'
import type { AccessControlUserDetail } from '../../types/accessControl.type'
import {
  getDepartmentDisplay,
  getUserStatusLabel,
  getUserTypeLabel,
} from '../../utils/accessControlLabels'
import { getUserAuditPath } from '../../utils/accessControlWarnings'
import { AccessRoleBadges } from './AccessRoleBadges'
import { t } from '@/i18n/t'

export function UserAccessHeader({ detail }: { detail: AccessControlUserDetail }) {
  const { identity } = detail
  const hasMissingDepartmentWarning = detail.access_warnings.some(
    (warning) => warning.code === 'EMPLOYEE_WITHOUT_DEPARTMENT'
  )

  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">{t('وصول المستخدم')}</p>
          <h1 className="text-xl font-bold text-slate-800">{t('صلاحيات')} {identity.name}</h1>
          <p className="mt-0.5 text-sm text-slate-500" dir="ltr">
            {identity.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/management/access-control" className="btn-secondary btn-sm">
            
            {t('العودة للقائمة')}
          </Link>
          <Can permission={MANAGEMENT_AUDIT_VIEW}>
            <Link to={getUserAuditPath(identity.id)} className="btn-secondary btn-sm">
              
              {t('عرض سجل تغييرات المستخدم')}
            </Link>
          </Can>
        </div>
      </div>

      <div className="card grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <p className="text-xs text-slate-500">{t('الحالة')}</p>
          <StatusBadge
            variant={identity.status === 1 ? 'success' : 'neutral'}
            label={getUserStatusLabel(identity.status)}
          />
        </div>
        <div>
          <p className="text-xs text-slate-500">{t('نوع الحساب')}</p>
          <p className="font-medium text-slate-800">{getUserTypeLabel(identity.user_type)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{t('القسم')}</p>
          <p className="font-medium text-slate-800">
            {getDepartmentDisplay(identity.department, {
              isSystemAccount: identity.is_system_account,
              hasMissingDepartmentWarning,
            })}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{t('التصنيف')}</p>
          <div className="flex flex-wrap gap-1">
            {identity.privileged && (
              <span className="rounded-md bg-navy-50 px-1.5 py-0.5 text-[11px] font-medium text-navy-800">
                
                {t('وصول إداري')}
              </span>
            )}
            {identity.is_system_account && (
              <span className="rounded-md bg-cyan-50 px-1.5 py-0.5 text-[11px] font-medium text-cyan-800">
                
                {t('حساب نظام')}
              </span>
            )}
          </div>
        </div>
        <div className="sm:col-span-2 xl:col-span-4">
          <p className="mb-1 text-xs text-slate-500">{t('الأدوار')}</p>
          <AccessRoleBadges roles={detail.roles} />
        </div>
      </div>

      <p className="text-sm text-slate-500">
        
        {t('هذا العرض يوضح الصلاحيات ولا يقوم بتسجيل الدخول كمستخدم')}
      </p>
    </header>
  )
}
