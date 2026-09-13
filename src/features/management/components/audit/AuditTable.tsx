import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { hideCols } from '@/components/shared/listTableVisibility'
import type { AuditLog } from '../../types/audit.type'
import { getAuditActorLabel } from '../../utils/auditActor'
import { summarizeAuditChange } from '../../utils/auditDiff'
import { formatAuditDateTime, getAuditActionLabel, getAuditCategoryLabel } from '../../utils/auditLabels'
import { looksLikeIdentifier } from '../../utils/auditTarget'
import { AuditSeverityBadge } from './AuditSeverityBadge'
import { AuditTargetLink } from './AuditTargetLink'
import { t } from '@/i18n/t'

interface AuditTableProps {
  items: AuditLog[]
  isLoading: boolean
  onSelect: (item: AuditLog) => void
  emptyTitle: string
  emptyDescription?: string
  onResetFilters?: () => void
}

export function AuditTable({
  items,
  isLoading,
  onSelect,
  emptyTitle,
  emptyDescription,
  onResetFilters,
}: AuditTableProps) {
  return (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className={`w-full table-sticky-actions ${hideCols({ 4: 'lg', 7: 'xl' })}`}>
          <thead className="table-header">
            <tr>
              <th className="table-header-cell">{t('الوقت')}</th>
              <th className="table-header-cell">{t('المستخدم')}</th>
              <th className="table-header-cell">{t('الإجراء')}</th>
              <th className="table-header-cell">{t('القسم / الوحدة')}</th>
              <th className="table-header-cell">{t('العنصر المتأثر')}</th>
              <th className="table-header-cell">{t('مستوى الأهمية')}</th>
              <th className="table-header-cell">{t('التغيير')}</th>
              <th className="table-header-cell">{t('التفاصيل')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <TableSkeleton rows={8} cols={7} />
            ) : items.length === 0 ? (
              <EmptyState
                title={emptyTitle}
                description={emptyDescription}
                colSpan={8}
                action={
                  onResetFilters
                    ? { label: t('مسح الفلاتر'), onClick: onResetFilters }
                    : undefined
                }
              />
            ) : (
              items.map((item) => {
                const actor = getAuditActorLabel(item.actor, item.metadata)
                return (
                  <tr
                    key={item.id}
                    className="table-row cursor-pointer"
                    onClick={() => onSelect(item)}
                  >
                    <td className="table-cell text-slate-500" dir="ltr">
                      {formatAuditDateTime(item.created_at)}
                    </td>
                    <td className="table-cell whitespace-normal">
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-800">{actor.name}</span>
                        {actor.secondary && (
                          <span className="text-xs text-slate-400" dir="ltr">
                            {actor.secondary}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="table-cell whitespace-normal font-medium text-slate-800">
                      {getAuditActionLabel(item.action)}
                    </td>
                    <td className="table-cell">{getAuditCategoryLabel(item.category)}</td>
                    <td className="table-cell whitespace-normal">
                      <AuditTargetLink target={item.target} />
                    </td>
                    <td className="table-cell">
                      <AuditSeverityBadge severity={item.severity} />
                    </td>
                    <td className="table-cell whitespace-normal text-slate-500">
                      <span
                        className="block max-w-[16rem] truncate"
                        dir={looksLikeIdentifier(summarizeAuditChange(item)) ? 'ltr' : undefined}
                      >
                        {summarizeAuditChange(item)}
                      </span>
                    </td>
                    <td className="table-cell">
                      <button
                        type="button"
                        className="text-sm font-medium text-navy-700 hover:underline"
                        onClick={(event) => {
                          event.stopPropagation()
                          onSelect(item)
                        }}
                      >
                        
                        {t('عرض')}
                      </button>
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
