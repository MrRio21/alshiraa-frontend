import { isOperationStage } from '../../utils/shipmentWorkflow'
import { getStageOwnershipMessage } from '../../utils/shipmentDetailPresentation'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'
import { OperationToEntryTransfer } from './OperationToEntryTransfer'

interface ShipmentNextActionCardProps {
  shipment: Shipment
  enabled?: boolean
}

export function ShipmentNextActionCard({
  shipment,
  enabled = true,
}: ShipmentNextActionCardProps) {
  const operation = isOperationStage(shipment)

  return (
    <div className="card p-6 space-y-4 border-navy-100">
      {operation ? (
        <OperationToEntryTransfer shipment={shipment} enabled={enabled} />
      ) : (
        <>
          <div>
            <h2 className="font-semibold text-slate-800">الإجراء التالي</h2>
            <p className="text-sm text-slate-600 mt-2">
              {getStageOwnershipMessage(shipment.current_stage as ShipmentStage)}
            </p>
          </div>
        </>
      )}
    </div>
  )
}
