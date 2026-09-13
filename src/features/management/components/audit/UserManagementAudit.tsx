import { useState } from 'react'
import { Can } from '@/components/shared/Can'
import { MANAGEMENT_AUDIT_VIEW } from '../../constants/permissions'
import { useManagementAuditLogs } from '../../hooks/useManagementAuditLogs'
import type { AuditLog } from '../../types/audit.type'
import { AuditDetailDrawer } from './AuditDetailDrawer'
import { ManagementAuditList } from './ManagementAuditList'
import { t } from '@/i18n/t'

interface UserManagementAuditProps {
  userId: number
  enabled?: boolean
}

export function UserManagementAudit({ userId, enabled = true }: UserManagementAuditProps) {
  const [selected, setSelected] = useState<AuditLog | null>(null)
  const query = useManagementAuditLogs({ user_id: userId, page: 1, per_page: 8 }, enabled)

  return (
    <Can permission={MANAGEMENT_AUDIT_VIEW}>
      <div className="space-y-3">
        <ManagementAuditList
          items={query.data?.items ?? []}
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
          onSelect={setSelected}
          emptyTitle={t('لا توجد تغييرات مسجّلة لهذا المستخدم')}
          fullHistoryTo={`/management/audit?user_id=${userId}`}
        />
        <AuditDetailDrawer
          item={selected}
          open={selected != null}
          onOpenChange={(open) => {
            if (!open) setSelected(null)
          }}
        />
      </div>
    </Can>
  )
}
