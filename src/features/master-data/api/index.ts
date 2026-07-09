import { createCrudService } from '@/lib/genericCrudService'
import type {
  FreightForwarder,
  CreateFreightForwarderInput,
  UpdateFreightForwarderInput,
  Agent,
  CreateAgentInput,
  UpdateAgentInput,
  Supplier,
  CreateSupplierInput,
  UpdateSupplierInput,
  Port,
  CreatePortInput,
  UpdatePortInput,
  Terminal,
  CreateTerminalInput,
  UpdateTerminalInput,
  ShippingLine,
  CreateShippingLineInput,
  UpdateShippingLineInput,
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

export const freightForwarderService = createCrudService<
  FreightForwarder,
  CreateFreightForwarderInput,
  UpdateFreightForwarderInput
>('/freight-forwarders')

export const agentService = createCrudService<
  Agent,
  CreateAgentInput,
  UpdateAgentInput
>('/agents')

export { clientService } from '@/features/clients/api/clientService'

export const supplierService = createCrudService<
  Supplier,
  CreateSupplierInput,
  UpdateSupplierInput
>('/suppliers')

export const portService = createCrudService<
  Port,
  CreatePortInput,
  UpdatePortInput
>('/ports')

export const terminalService = createCrudService<
  Terminal,
  CreateTerminalInput,
  UpdateTerminalInput
>('/terminals')

export const shippingLineService = createCrudService<
  ShippingLine,
  CreateShippingLineInput,
  UpdateShippingLineInput
>('/shipping-lines')

export const shipmentStatusService = createCrudService<
  ShipmentStatus,
  CreateShipmentStatusInput,
  UpdateShipmentStatusInput
>('/shipment-statuses')

export const clearanceStatusService = createCrudService<
  ClearanceStatus,
  CreateClearanceStatusInput,
  UpdateClearanceStatusInput
>('/clearance-statuses')

export const vesselStatusService = createCrudService<
  VesselStatus,
  CreateVesselStatusInput,
  UpdateVesselStatusInput
>('/vessel-statuses')
