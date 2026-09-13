import { History } from 'lucide-react'
import { ShipmentAssignmentSection } from '../workflow/ShipmentAssignmentSection'
import { ShipmentStageSection } from '../workflow/ShipmentStageSection'
import { ShipmentUpdatesTab } from '../workflow/ShipmentUpdatesTab'
import { ShipmentActivityTimeline } from '../activity/ShipmentActivityTimeline'
import { Can } from '@/components/shared/Can'
import { ShipmentManagementAudit } from '@/features/management/components/audit/ShipmentManagementAudit'
import { MANAGEMENT_AUDIT_VIEW } from '@/features/management/constants/permissions'
import { isOperationStage } from '../../utils/shipmentWorkflow'
import type { Shipment } from '../../types/shipment.type'
import { DetailCollapse, DetailPanel } from './DetailLayout'
import { t } from '@/i18n/t'

interface ShipmentHistoryTabProps {
  shipment: Shipment
  enabled?: boolean
}

export function ShipmentHistoryTab({ shipment, enabled = true }: ShipmentHistoryTabProps) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
      <div className="order-1 min-w-0 space-y-3">
        <ShipmentStageSection
          shipment={shipment}
          enabled={enabled}
          hideTransfer={isOperationStage(shipment) || shipment.current_stage === 'entry'}
        />
        <ShipmentAssignmentSection shipment={shipment} enabled={enabled} />

        <DetailCollapse
          title={t('التحديثات اليومية')}
          description={t('للعرض والتقارير فقط — لا يُستخدم لتعديل الشحنة أو التحويل إلى النقل.')}
          defaultOpen={false}
        >
          <ShipmentUpdatesTab shipmentId={shipment.id} />
        </DetailCollapse>

        <Can permission={MANAGEMENT_AUDIT_VIEW}>
          <DetailCollapse
            title={t('سجل الإدارة')}
            description={t('أحداث إدارية أو حساسة من سجل النشاط العام — لا يغني عن سجل الشحنة التشغيلي.')}
            defaultOpen={false}
          >
            <ShipmentManagementAudit shipmentId={shipment.id} enabled={enabled} />
          </DetailCollapse>
        </Can>
      </div>

      <aside className="order-2 min-w-0 lg:sticky lg:top-[8.25rem] lg:self-start lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">
        <DetailPanel
          compact
          title={t('سجل النشاط')}
          tone="accent"
          action={
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
              <History className="h-3.5 w-3.5" />
            </span>
          }
        >
          <ShipmentActivityTimeline shipmentId={shipment.id} variant="sidebar" />
        </DetailPanel>
      </aside>
    </div>
  )
}
