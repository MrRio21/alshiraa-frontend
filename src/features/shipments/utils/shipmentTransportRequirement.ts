import type { Shipment } from '../types/shipment.type'
import type { ShipmentFollowUp } from '../types/followUp.type'
import type { TransportReadiness } from '../types/clearanceWorkflow.type'
import { t } from '@/i18n/t'

export const TRANSPORT_NOT_REQUIRED_LABEL_AR = 'تخليص فقط — النقل غير مطلوب'
export const TRANSPORT_NOT_REQUIRED_LABEL_EN = 'Clearance Only — Transport Not Required'

const READY_FOR_CLEARANCE_EN = /ready\s*for\s*clearance/i
const READY_FOR_CLEARANCE_AR = /جاهز[ة]? لل(تخليص|فسح)/

export function isTransportNotRequired(
  shipment: Pick<Shipment, 'transport' | 'transport_required'> | null | undefined
): boolean {
  if (!shipment) return false
  if (shipment.transport?.required === false) return true
  if (shipment.transport?.status === 'not_required') return true
  if (shipment.transport_required === false) return true
  return false
}

export function transportRequirementLabel(
  shipment: Pick<Shipment, 'transport' | 'transport_required'> | null | undefined
): string | null {
  if (!isTransportNotRequired(shipment)) return null
  return t(TRANSPORT_NOT_REQUIRED_LABEL_AR)
}

export function isReadyForClearanceStatus(status: {
  name?: string | null
  name_ar?: string | null
  name_en?: string | null
} | null | undefined): boolean {
  if (!status) return false
  const en = status.name_en?.trim() ?? ''
  const ar = status.name_ar?.trim() ?? status.name?.trim() ?? ''
  return READY_FOR_CLEARANCE_EN.test(en) || READY_FOR_CLEARANCE_EN.test(ar) || READY_FOR_CLEARANCE_AR.test(ar)
}

export function isEligibleToFinishWithoutTransport(options: {
  shipment: Pick<Shipment, 'current_stage' | 'transport' | 'transport_required'> | null | undefined
  canTransfer: boolean
  followUp?: ShipmentFollowUp | null
  readiness?: TransportReadiness | null
}): boolean {
  const { shipment, canTransfer, followUp, readiness } = options
  if (!shipment || !canTransfer) return false
  if (shipment.current_stage !== 'follow_up') return false
  if (isTransportNotRequired(shipment)) return false

  if (readiness?.details?.clearance_ready_for_clearance === true) return true
  if (isReadyForClearanceStatus(followUp?.clearance_status)) return true
  return false
}
