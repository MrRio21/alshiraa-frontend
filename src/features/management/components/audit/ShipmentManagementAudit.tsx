import { useState } from 'react'
import { Can } from '@/components/shared/Can'
import { MANAGEMENT_AUDIT_VIEW } from '../../constants/permissions'
import { useManagementAuditLogs } from '../../hooks/useManagementAuditLogs'
import type { AuditLog } from '../../types/audit.type'
import { AuditDetailDrawer } from './AuditDetailDrawer'
import { ManagementAuditList } from './ManagementAuditList'
import { t } from '@/i18n/t'

interface ShipmentManagementAuditProps {
  shipmentId: number
  enabled?: boolean
}

export function ShipmentManagementAudit({ shipmentId, enabled = true }: ShipmentManagementAuditProps) {
  const [selected, setSelected] = useState<AuditLog | null>(null)
  const query = useManagementAuditLogs(
    { shipment_id: shipmentId, page: 1, per_page: 8 },
    enabled
  )

  return (
    <Can permission={MANAGEMENT_AUDIT_VIEW}>
      <div className="space-y-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{t('سجل الإدارة')}</h3>
          <p className="text-xs text-slate-500">
            
            {t('أحداث إدارية أو حساسة مرتبطة بهذه الشحنة — منفصل عن سجل الشحنة التشغيلي')}
          </p>
        </div>
        <ManagementAuditList
          items={query.data?.items ?? []}
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
          onSelect={setSelected}
          emptyTitle={t('لا توجد أحداث إدارية لهذه الشحنة')}
          fullHistoryTo={`/management/audit?shipment_id=${shipmentId}`}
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
