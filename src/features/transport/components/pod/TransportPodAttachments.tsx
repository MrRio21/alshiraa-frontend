import { PodSignatureUploader } from './PodSignatureUploader'
import { PodStampUploader } from './PodStampUploader'
import type { TransportPod } from '../../types/transportPod.type'
import { isPodLocked } from '../../utils/transportPod.helpers'

interface TransportPodAttachmentsProps {
  tripId: number
  orderId?: number
  shipmentContainerId?: number | null
  pod: TransportPod
}

export function TransportPodAttachments({
  tripId,
  orderId,
  shipmentContainerId,
  pod,
}: TransportPodAttachmentsProps) {
  const locked = isPodLocked(pod)
  const containerId = shipmentContainerId ?? pod.shipment_container_id ?? undefined

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-medium text-slate-800">أدلة التسليم</h3>
        <p className="text-xs text-slate-500 mt-1">توقيع وختم المستلم — JPEG / PNG / WEBP حتى 5 ميجابايت.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <PodSignatureUploader
          tripId={tripId}
          orderId={orderId}
          shipmentContainerId={containerId}
          signature={pod.signature}
          disabled={locked}
        />
        <PodStampUploader
          tripId={tripId}
          orderId={orderId}
          shipmentContainerId={containerId}
          stamp={pod.stamp}
          disabled={locked}
        />
      </div>
    </div>
  )
}
