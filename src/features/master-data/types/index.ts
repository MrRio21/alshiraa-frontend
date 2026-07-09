import type { BaseEntity, CreateInput, UpdateInput } from '@/types/api.type'

// ── Integer Enums (stored as integers in the backend) ─────────────────────────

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

// ── 1. FreightForwarder ───────────────────────────────────────────────────────

export interface FreightForwarder extends BaseEntity {
  name_ar: string
  name_en: string
  email: string | null
  status: EntityStatus
}

export type CreateFreightForwarderInput = CreateInput<FreightForwarder>
export type UpdateFreightForwarderInput = UpdateInput<FreightForwarder>

// ── 2. Agent ─────────────────────────────────────────────────────────────────

export interface Agent extends BaseEntity {
  name_ar: string
  name_en: string
  email: string | null
  phone: string | null
  commission_rate: number | null
  status: EntityStatus
}

export type CreateAgentInput = CreateInput<Agent>
export type UpdateAgentInput = UpdateInput<Agent>

// ── 3. Client (canonical definition in features/clients) ───────────────────

export type {
  Client,
  CreateClientInput,
  UpdateClientInput,
} from '@/features/clients/types/client.type'

// ── 4. Supplier ──────────────────────────────────────────────────────────────

export interface Supplier extends BaseEntity {
  client_code: string | null
  name_ar: string
  name_en: string
  phone: string | null
  email: string | null
  invoice_type: InvoiceType
  default_payment_responsibility: PaymentResponsibility
  vat_number: string | null
  cr_number: string | null
  cr_expiry_date: string | null
  credit_limit: number | null
  credit_days: number | null
  country: string | null
  city: string | null
  district: string | null
  street_name: string | null
  building_number: string | null
  postal_code: string | null
  default_agent_id: number | null
  show_in_all_branches: boolean
  status: EntityStatus
}

export type CreateSupplierInput = CreateInput<Supplier>
export type UpdateSupplierInput = UpdateInput<Supplier>

// ── 5. Port ──────────────────────────────────────────────────────────────────

export interface Port extends BaseEntity {
  code: string
  /** الاسم حسب locale الـ API — للعرض فقط */
  name?: string
  name_ar: string
  name_en: string | null
  country: string | null
  status: EntityStatus
}

export type CreatePortInput = CreateInput<Port>
export type UpdatePortInput = UpdateInput<Port>

// ── 6. Terminal ───────────────────────────────────────────────────────────────

export interface Terminal extends BaseEntity {
  port_id: number
  code: string | null
  name?: string
  name_ar: string
  name_en: string | null
  status: EntityStatus
  /** Read-only — populated via eager load, not sent in create/update. */
  port?: Pick<Port, 'id' | 'code' | 'name_ar' | 'name_en'>
}

export type CreateTerminalInput = Omit<CreateInput<Terminal>, 'port'>
export type UpdateTerminalInput = Partial<CreateTerminalInput>

// ── 7. ShippingLine ───────────────────────────────────────────────────────────

export interface ShippingLine extends BaseEntity {
  name_ar: string
  name_en: string
  status: EntityStatus
}

export type CreateShippingLineInput = CreateInput<ShippingLine>
export type UpdateShippingLineInput = UpdateInput<ShippingLine>

// ── 8. ShipmentStatus ────────────────────────────────────────────────────────

export interface ShipmentStatus extends BaseEntity {
  name_ar: string
  name_en: string
  /** Hex color code used for the status badge, e.g. "#22c55e". */
  color: string
  /** Display order in the UI — lower = earlier in workflow. */
  order: number
}

export type CreateShipmentStatusInput = CreateInput<ShipmentStatus>
export type UpdateShipmentStatusInput = UpdateInput<ShipmentStatus>

// ── 9. ClearanceStatus ───────────────────────────────────────────────────────

export interface ClearanceStatus extends BaseEntity {
  name_ar: string
  name_en: string
  color: string
  order: number
}

export type CreateClearanceStatusInput = CreateInput<ClearanceStatus>
export type UpdateClearanceStatusInput = UpdateInput<ClearanceStatus>

// ── 10. VesselStatus ─────────────────────────────────────────────────────────

export interface VesselStatus extends BaseEntity {
  name_ar: string
  name_en: string
  color: string
  order: number
}

export type CreateVesselStatusInput = CreateInput<VesselStatus>
export type UpdateVesselStatusInput = UpdateInput<VesselStatus>
