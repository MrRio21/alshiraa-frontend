/** GLS Transport intake — payloads for `/transport/shipments`. */
import type { CargoForm, OperationType, ShipmentMode } from '@/features/transport/types/shipment.type'
import type { ContainerSize, ContainerType } from '../constants/transportShipment.constants'
import type { PickupPlaceType } from './transportWorkQueue.type'

/**
 * A container's own pickup / delivery. Omitted fields mean "same as the
 * shipment"; sending any field of a side makes that side the container's own,
 * and `uses_shipment_*: true` returns it to the shipment.
 */
export interface TransportShipmentContainerPlacesInput {
  uses_shipment_pickup?: boolean
  pickup_place_type?: Exclude<PickupPlaceType, 'port'> | null
  pickup_yard_id?: number | null
  pickup_city_id?: number | null
  pickup_location_url?: string | null
  uses_shipment_delivery?: boolean
  delivery_city_id?: number | null
  location_url?: string | null
  recipient_name?: string | null
  recipient_phone?: string | null
}

export interface TransportShipmentContainerInput extends TransportShipmentContainerPlacesInput {
  container_number: string
  container_size?: ContainerSize | null
  container_type?: ContainerType | null
  gross_weight?: number | null
  /** YYYY-MM-DD — overrides the shipment-wide return date for this container. */
  return_due_date?: string | null
  /** Fasah appointment (YYYY-MM-DDTHH:mm). */
  fasah_appointment_at?: string | null
  notes?: string | null
}

export interface TransportShipmentHeaderInput {
  client_id: number
  sub_client_id?: number | null
  client_reference_number?: string | null
  bayan_number?: string | null
  bl_number: string
  operation_type?: OperationType
  shipment_mode?: ShipmentMode
  cargo_form?: CargoForm
  shipping_line_id?: number | null
  /** The port — when set it is the pickup place of every container. */
  port_of_entry_id?: number | null
  /** 0 normal, 1 high, 2 urgent. */
  priority?: number
  notes?: string | null

  cargo_description?: string | null
  /** Sent as typed (numeric string) — the backend validates and casts. */
  packages_count?: number | string | null
  gross_weight?: number | string | null

  pickup_place_type?: PickupPlaceType | null
  pickup_yard_id?: number | null
  /** Required for a city pickup; taken from the port / yard otherwise. */
  pickup_city_id?: number | null
  pickup_location_url?: string | null
  delivery_city_id: number
  location_url?: string | null
  recipient_name?: string | null
  recipient_phone: string
  requested_delivery_at?: string | null
  delivery_notes?: string | null
}

export interface CreateTransportShipmentPayload extends TransportShipmentHeaderInput {
  /** YYYY-MM-DD — applied to every container unless one sends its own. */
  return_due_date?: string | null
  /** Container cargo only — omitted for bulk / general / air / land cargo. */
  containers?: TransportShipmentContainerInput[]
}

export type UpdateTransportShipmentPayload = Partial<TransportShipmentHeaderInput> & {
  /** Manager / admin / developer only — the backend rejects it for anyone else. */
  transaction_number?: string
}

export interface SetTransportShipmentReturnDatePayload {
  return_due_date: string | null
  container_ids?: number[]
}

/** Shipment-level attachment types the customer sends with a transport request. */
export const TRANSPORT_ATTACHMENT_TYPE_CODES = [
  'customs_declaration',
  'exit_permit',
  'transport_order',
  'return_email',
  'transport_notice',
] as const
export type TransportAttachmentTypeCode = (typeof TRANSPORT_ATTACHMENT_TYPE_CODES)[number]

/** Extra files with a name the employee types — shipment or container. */
export const OTHER_ATTACHMENT_TYPE_CODE = 'other_attachment'

/** Container port (Fasah) appointment file — uploaded when preparing the movement. */
export const PORT_APPOINTMENT_TYPE_CODE = 'fasah_appointment'

/** Attachment types that belong to one container. */
// The Fasah appointment is recorded elsewhere (not at intake) — only the client POD here.
export const CONTAINER_ATTACHMENT_TYPE_CODES = ['client_pod'] as const
export type ContainerAttachmentTypeCode = (typeof CONTAINER_ATTACHMENT_TYPE_CODES)[number]
