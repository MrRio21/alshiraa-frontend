import { ShipmentAssignmentSection } from '../workflow/ShipmentAssignmentSection'
import { ShipmentStageSection } from '../workflow/ShipmentStageSection'
import { ShipmentUpdatesTab } from '../workflow/ShipmentUpdatesTab'
import { isOperationStage } from '../../utils/shipmentWorkflow'
import type { Shipment } from '../../types/shipment.type'

interface ShipmentHistoryTabProps {
  shipment: Shipment
  enabled?: boolean
}

export function ShipmentHistoryTab({ shipment, enabled = true }: ShipmentHistoryTabProps) {
  return (
    <div className="space-y-5">
      <div className="card p-4">
        <p className="font-medium text-slate-800">سجل تحديثات الشحنة</p>
        <p className="text-xs text-slate-400 mt-1">
          هذا السجل الزمني للشحنة — التحديث اليومي وحدة منفصلة ولا يُضمَّن نموذجه هنا.
        </p>
      </div>
      <ShipmentUpdatesTab shipmentId={shipment.id} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ShipmentStageSection
          shipment={shipment}
          enabled={enabled}
          hideTransfer={
            isOperationStage(shipment) || shipment.current_stage === 'entry'
          }
        />
        <ShipmentAssignmentSection shipment={shipment} enabled={enabled} />
      </div>
    </div>
  )
}
