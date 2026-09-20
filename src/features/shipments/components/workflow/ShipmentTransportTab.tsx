import type { Shipment } from '../../types/shipment.type'
import { isTransportNotRequired } from '../../utils/shipmentTransportRequirement'
import {
  isTransportOperationalStage,
  type TransportFixTab,
} from '../../utils/transportReadinessPresentation'
import { FollowUpTransportTab } from '../follow-up/FollowUpTransportTab'
import { TransportReadinessCard } from './TransportReadinessCard'
import { ShipmentRequirementsTab } from './ShipmentRequirementsTab'
import { ShipmentClosureChecksSection } from './ShipmentClosureChecksSection'
import { DetailCollapse } from '../detail/DetailLayout'
import { t } from '@/i18n/t'

interface ShipmentTransportTabProps {
  shipment: Shipment
  enabled?: boolean
  onNavigateTab?: (tab: TransportFixTab) => void
}

/**
 * Transport tab for shipment detail — always scoped to the open shipment:
 * - GET /shipments/{id}/transport-readiness for gate evaluation
 * - shipment.transport_summary for order/trip/container status of THIS transaction
 */
export function ShipmentTransportTab({
  shipment,
  enabled = true,
  onNavigateTab,
}: ShipmentTransportTabProps) {
  const operational = isTransportOperationalStage(shipment.current_stage)
  const transportNotRequired = isTransportNotRequired(shipment)
  const showClosureOpen =
    shipment.current_stage === 'closure' ||
    shipment.current_stage === 'closed' ||
    shipment.current_stage === 'settled'

  return (
    <div className="space-y-4" key={`transport-${shipment.id}`}>
      <TransportReadinessCard
        shipment={shipment}
        enabled={enabled}
        onNavigateTab={onNavigateTab}
      />

      {transportNotRequired || operational ? (
        <FollowUpTransportTab shipment={shipment} />
      ) : (
        <ShipmentRequirementsTab shipmentId={shipment.id} enabled={enabled} />
      )}

      <DetailCollapse
        title={t('فحوصات الإغلاق')}
        description={
          transportNotRequired
            ? t('تخليص فقط — فحوصات النقل وإثبات التسليم غير مطلوبة')
            : t('بعد اكتمال النقل لهذه الشحنة')
        }
        defaultOpen={showClosureOpen}
      >
        <ShipmentClosureChecksSection shipment={shipment} enabled={enabled} />
      </DetailCollapse>
    </div>
  )
}
