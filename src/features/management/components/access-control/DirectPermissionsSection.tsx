import type { AccessDirectAnalysis, AccessPermissionGroup } from '../../types/accessControl.type'
import {
  formatPermissionSources,
  getPermissionLabel,
  getPermissionResourceLabel,
  getPermissionSlugParts,
} from '../../utils/accessControlLabels'
import { t } from '@/i18n/t'

interface DirectPermissionsSectionProps {
  analysis: AccessDirectAnalysis[]
  groups: AccessPermissionGroup[]
}

export function DirectPermissionsSection({ analysis, groups }: DirectPermissionsSectionProps) {
  if (!analysis.length) {
    return (
      <p className="text-sm text-slate-500">{t('لا توجد صلاحيات مباشرة لهذا المستخدم')}</p>
    )
  }

  const sourceMap = new Map(
    groups.flatMap((group) =>
      group.permissions.map((permission) => [permission.name, permission] as const)
    )
  )

  return (
    <div className="space-y-3">
      {analysis.map((item) => {
        const grouped = sourceMap.get(item.permission)
        const { resource } = getPermissionSlugParts(item.permission)
        return (
          <article key={item.permission} className="rounded-xl border border-slate-200 px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {getPermissionLabel(item.permission, grouped?.label_ar, grouped?.label_en)}
                </p>
                <p className="text-[11px] text-slate-400" dir="ltr">
                  {item.permission}
                </p>
              </div>
              {item.redundant && (
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  
                  {t('زائدة عن الحاجة')}
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              
              {t('المصدر:')} {formatPermissionSources(grouped?.sources ?? [{ type: 'direct' }])}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              
              {t('المجموعة:')} {getPermissionResourceLabel(grouped?.resource ?? resource, grouped ? undefined : null)}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {item.redundant
                ? t('هذه الصلاحية مضافة مباشرة لكنها موجودة بالفعل من خلال الدور')
                : t('هذه الصلاحية أضيفت مباشرة ولا تأتي من أي دور')}
            </p>
          </article>
        )
      })}
    </div>
  )
}
