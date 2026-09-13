import { Link } from 'react-router-dom'
import { getErrorMessage } from '@/lib/axios'
import type { AuditLog } from '../../types/audit.type'
import { getAuditActorLabel } from '../../utils/auditActor'
import { summarizeAuditChange } from '../../utils/auditDiff'
import { formatAuditDateTime, getAuditActionLabel } from '../../utils/auditLabels'
import { AuditSeverityBadge } from './AuditSeverityBadge'
import { ManagementErrorState, ManagementSkeleton } from '../shared/ManagementState'
import { t } from '@/i18n/t'

interface ManagementAuditListProps {
  items: AuditLog[]
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  onSelect?: (item: AuditLog) => void
  emptyTitle: string
  fullHistoryTo?: string
  fullHistoryLabel?: string
}

export function ManagementAuditList({
  items,
  isLoading,
  isError,
  error,
  onRetry,
  onSelect,
  emptyTitle,
  fullHistoryTo,
  fullHistoryLabel = t('عرض في سجل النشاط'),
}: ManagementAuditListProps) {
  if (isLoading) {
    return <ManagementSkeleton rows={3} />
  }

  if (isError) {
    return (
      <ManagementErrorState
        message={getErrorMessage(error, t('تعذر تحميل سجل الإدارة'))}
        onRetry={onRetry}
      />
    )
  }

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-500">{emptyTitle}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((item) => {
            const actor = getAuditActorLabel(item.actor, item.metadata)
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className="flex w-full flex-col gap-1 px-1 py-2.5 text-start hover:bg-slate-50"
                  onClick={() => onSelect?.(item)}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-800">
                      {getAuditActionLabel(item.action)}
                    </span>
                    <AuditSeverityBadge severity={item.severity} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span>{actor.name}</span>
                    <span dir="ltr">{formatAuditDateTime(item.created_at)}</span>
                  </div>
                  <p className="truncate text-xs text-slate-400">{summarizeAuditChange(item)}</p>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {fullHistoryTo && (
        <Link to={fullHistoryTo} className="inline-flex text-sm font-medium text-navy-700 hover:underline">
          {fullHistoryLabel}
        </Link>
      )}
    </div>
  )
}
