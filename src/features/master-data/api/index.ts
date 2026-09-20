export { freightForwarderService } from '@/features/freight-forwarders/api/freightForwarderService'
export { agentService } from '@/features/agents/api/agentService'
export { brokerService } from '@/features/brokers/api/brokerService'
export { clientService } from '@/features/clients/api/clientService'
export { supplierService } from '@/features/suppliers/api/supplierService'
export { portService } from '@/features/ports/api/portService'
export { terminalService } from '@/features/terminals/api/terminalService'
export { shippingLineService } from '@/features/shipping-lines/api/shippingLineService'

import { createCrudService } from '@/lib/genericCrudService'
import type {
  ShipmentStatus,
  CreateShipmentStatusInput,
  UpdateShipmentStatusInput,
  ClearanceStatus,
  CreateClearanceStatusInput,
  UpdateClearanceStatusInput,
  VesselStatus,
  CreateVesselStatusInput,
  UpdateVesselStatusInput,
} from '../types'

/** @deprecated not present in Postman V5 — kept for out-of-scope consumers */
export const shipmentStatusService = createCrudService<
  ShipmentStatus,
  CreateShipmentStatusInput,
  UpdateShipmentStatusInput
>('/shipment-statuses')

/** @deprecated not present in Postman V5 — kept for out-of-scope consumers */
export const clearanceStatusService = createCrudService<
  ClearanceStatus,
  CreateClearanceStatusInput,
  UpdateClearanceStatusInput
>('/clearance-statuses')

/** @deprecated not present in Postman V5 — kept for out-of-scope consumers */
export const vesselStatusService = createCrudService<
  VesselStatus,
  CreateVesselStatusInput,
  UpdateVesselStatusInput
>('/vessel-statuses')
