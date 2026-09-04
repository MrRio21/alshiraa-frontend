import { ShipmentAssignmentSection } from '../workflow/ShipmentAssignmentSection'
import { ShipmentStageSection } from '../workflow/ShipmentStageSection'
import { ShipmentUpdatesTab } from '../workflow/ShipmentUpdatesTab'
import { ShipmentActivityTimeline } from '../activity/ShipmentActivityTimeline'
import { isOperationStage } from '../../utils/shipmentWorkflow'
import type { Shipment } from '../../types/shipment.type'
import { DetailCollapse } from './DetailLayout'

interface ShipmentHistoryTabProps {
  shipment: Shipment
  enabled?: boolean
}

export function ShipmentHistoryTab({ shipment, enabled = true }: ShipmentHistoryTabProps) {
  return (
    <div className="space-y-4">
      <DetailCollapse title="سجل النشاط" description="أحداث الشحنة من النظام" defaultOpen>
        <ShipmentActivityTimeline shipmentId={shipment.id} />
      </DetailCollapse>

      <DetailCollapse
        title="التحديثات اليومية"
        description="للعرض والتقارير فقط — لا يُستخدم لتعديل الشحنة أو التحويل إلى النقل."
        defaultOpen={false}
      >
        <ShipmentUpdatesTab shipmentId={shipment.id} />
      </DetailCollapse>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ShipmentStageSection
          shipment={shipment}
          enabled={enabled}
          hideTransfer={isOperationStage(shipment) || shipment.current_stage === 'entry'}
        />
        <ShipmentAssignmentSection shipment={shipment} enabled={enabled} />
      </div>
    </div>
  )
}
