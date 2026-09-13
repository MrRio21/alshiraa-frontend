import type { AccessAssigneeCapability } from '../../types/accessControl.type'
import { getAssigneeCapabilityLabel } from '../../utils/accessControlLabels'
import { getDepartmentLabel, getStageLabel } from '../../utils/managementLabels'
import { t } from '@/i18n/t'

export function AccessPreviewDisclaimer({
  capabilities,
}: {
  capabilities: AccessAssigneeCapability[]
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
      <p className="text-sm font-medium text-slate-800">
        
        {t('هذا العرض يوضح الصلاحيات العامة للحساب. بعض العمليات تعتمد أيضًا على المرحلة والقسم والموظف المسؤول عن المعاملة.')}
      </p>
      {capabilities.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm text-slate-600">
          {capabilities.map((item) => (
            <li key={item.code}>
              <span className="font-medium text-slate-700">{getAssigneeCapabilityLabel(item.code)}</span>
              {item.requires_eligible_department && (
                <span>  {t('— قسم')} {getDepartmentLabel(item.requires_eligible_department)}</span>
              )}
              {item.stage && <span>  {t('— مرحلة')} {getStageLabel(item.stage)}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
