import type { BaseEntity, CreateInput, UpdateInput } from '@/types/api.type'

// ── Integer Enums (still used by Transport / legacy consumers) ────────────────

export enum InvoiceType {
  TaxInvoice = 0,
  Simplified = 1,
  Proforma = 2,
}

export enum PaymentResponsibility {
  Agency = 0,
  Client = 1,
}

export enum EntityStatus {
  Inactive = 0,
  Active = 1,
}

export enum ShipmentType {
  SeaPort = 0,
  LandBorder = 1,
  Airport = 2,
}

export enum ShipmentWorkflowStatus {
  Draft = 0,
  Confirmed = 1,
  InTransit = 2,
  Arrived = 3,
  Closed = 4,
  Cancelled = 5,
}

// ── Re-exports from V5 feature modules ───────────────────────────────────────

export type {
  FreightForwarder,
  CreateFreightForwarderInput,
  UpdateFreightForwarderInput,
} from '@/features/freight-forwarders/types/freightForwarder.type'

export type {
  Agent,
  CreateAgentInput,
  UpdateAgentInput,
} from '@/features/agents/types/agent.type'

export type {
  Broker,
  CreateBrokerInput,
  UpdateBrokerInput,
} from '@/features/brokers/types/broker.type'

export type {
  Client,
  CreateClientInput,
  UpdateClientInput,
} from '@/features/clients/types/client.type'

export type {
  Supplier,
  CreateSupplierInput,
  UpdateSupplierInput,
} from '@/features/suppliers/types/supplier.type'

export type {
  Port,
  CreatePortInput,
  UpdatePortInput,
  PortListParams,
  PortType,
} from '@/features/ports/types/port.type'

export type {
  Terminal,
  CreateTerminalInput,
  UpdateTerminalInput,
  TerminalListParams,
} from '@/features/terminals/types/terminal.type'

export type {
  ShippingLine,
  CreateShippingLineInput,
  UpdateShippingLineInput,
} from '@/features/shipping-lines/types/shippingLine.type'

// ── Legacy lookup stubs (not in Postman V5 Master Data) ───────────────────────

export interface ShipmentStatus extends BaseEntity {
  name_ar: string
  name_en: string
  color: string
  order: number
}

export type CreateShipmentStatusInput = CreateInput<ShipmentStatus>
export type UpdateShipmentStatusInput = UpdateInput<ShipmentStatus>

export interface ClearanceStatus extends BaseEntity {
  name_ar: string
  name_en: string
  color: string
  order: number
}

export type CreateClearanceStatusInput = CreateInput<ClearanceStatus>
export type UpdateClearanceStatusInput = UpdateInput<ClearanceStatus>

export interface VesselStatus extends BaseEntity {
  name_ar: string
  name_en: string
  color: string
  order: number
}

export type CreateVesselStatusInput = CreateInput<VesselStatus>
export type UpdateVesselStatusInput = UpdateInput<VesselStatus>
