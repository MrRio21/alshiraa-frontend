/** GLS Transport intake — payloads for `/transport/shipments`. */
import type { CargoForm, OperationType, ShipmentMode } from '@/features/shipments/types/shipment.type'
import type { ContainerSize, ContainerType } from '../constants/transportShipment.constants'

export interface TransportShipmentContainerInput {
  container_number: string
  container_size?: ContainerSize | null
  container_type?: ContainerType | null
  gross_weight?: number | null
  /** YYYY-MM-DD — overrides the shipment-wide return date for this container. */
  return_due_date?: string | null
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
  port_of_entry_id?: number | null
  notes?: string | null

  cargo_description?: string | null
  /** Sent as typed (numeric string) — the backend validates and casts. */
  packages_count?: number | string | null
  gross_weight?: number | string | null

  pickup_city_id: number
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

/** Attachment types the customer sends with a transport request. */
export const TRANSPORT_ATTACHMENT_TYPE_CODES = ['transport_notice', 'exit_permit', 'transport_order'] as const
export type TransportAttachmentTypeCode = (typeof TRANSPORT_ATTACHMENT_TYPE_CODES)[number]
