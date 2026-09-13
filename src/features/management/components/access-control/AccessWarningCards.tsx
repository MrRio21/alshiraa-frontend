import { Link } from 'react-router-dom'
import type { AccessWarning } from '../../types/accessControl.type'
import {
  getAccessWarningSeverityLabel,
  isInformationalSeverity,
  isInterventionSeverity,
  sortAccessWarnings,
} from '../../utils/accessControlLabels'
import {
  getAccessWarningDescription,
  getShipmentPath,
  getWarningSampleShipmentIds,
} from '../../utils/accessControlWarnings'
import { t } from '@/i18n/t'

function cardClass(severity: string): string {
  if (severity === 'high') return 'border-red-200 bg-red-50/70'
  if (severity === 'medium') return 'border-amber-200 bg-amber-50/70'
  return 'border-slate-200 bg-slate-50'
}

function badgeClass(severity: string): string {
  if (severity === 'high') return 'bg-red-100 text-red-700'
  if (severity === 'medium') return 'bg-amber-100 text-amber-800'
  return 'bg-cyan-100 text-cyan-800'
}

export function AccessWarningCards({ warnings }: { warnings: AccessWarning[] }) {
  if (!warnings.length) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
        
        {t('لا توجد ملاحظات على إعدادات الوصول الحالية')}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {sortAccessWarnings(warnings).map((warning, index) => {
        const shipmentIds = getWarningSampleShipmentIds(warning)
        return (
          <article
            key={`${warning.code}-${index}`}
            className={`rounded-xl border px-4 py-3 ${cardClass(warning.severity)}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="text-sm font-medium text-slate-800">
                {getAccessWarningDescription(warning)}
              </p>
              <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${badgeClass(warning.severity)}`}>
                {isInterventionSeverity(warning.severity)
                  ? warning.severity === 'high'
                    ? t('يحتاج تدخل')
                    : t('يحتاج إلى مراجعة')
                  : isInformationalSeverity(warning.severity)
                    ? t('معلومة وصول')
                    : getAccessWarningSeverityLabel(warning.severity)}
              </span>
            </div>
            {shipmentIds.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {shipmentIds.map((id) => (
                  <Link key={id} to={getShipmentPath(id)} className="text-navy-700 hover:underline">
                    
                    {t('شحنة #')}{id}
                  </Link>
                ))}
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
