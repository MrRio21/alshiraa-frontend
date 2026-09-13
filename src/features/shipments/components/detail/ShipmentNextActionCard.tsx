import { isOperationStage } from '../../utils/shipmentWorkflow'
import { getStageOwnershipMessage } from '../../utils/shipmentDetailPresentation'
import type { Shipment, ShipmentStage } from '../../types/shipment.type'
import { OperationToEntryTransfer } from './OperationToEntryTransfer'
import { DetailPanel } from './DetailLayout'
import { useAuthStore } from '@/store/authStore'
import { isCurrentShipmentAssignee } from '../../utils/shipmentWorkflow'
import { t } from '@/i18n/t'

interface ShipmentNextActionCardProps {
  shipment: Shipment
  enabled?: boolean
}

export function ShipmentNextActionCard({
  shipment,
  enabled = true,
}: ShipmentNextActionCardProps) {
  const user = useAuthStore((state) => state.user)
  const operation = isOperationStage(shipment)
  const isAssignee = isCurrentShipmentAssignee(shipment, user)
  const showTransfer = operation && enabled && isAssignee

  return (
    <DetailPanel
      title={t('الإجراء التالي')}
      tone="accent"
      description={
        showTransfer
          ? t('إنهاء مرحلة العمليات والتحويل إلى قسم الإدخال')
          : undefined
      }
    >
      {showTransfer ? (
        <OperationToEntryTransfer shipment={shipment} enabled={enabled} />
      ) : (
        <p className="text-sm leading-relaxed text-slate-600">
          {getStageOwnershipMessage(shipment.current_stage as ShipmentStage)}
        </p>
      )}
    </DetailPanel>
  )
}
