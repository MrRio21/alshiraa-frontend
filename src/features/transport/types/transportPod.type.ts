import type { BaseEntity } from '@/types/api.type'

export type TransportPodDeliveryStatus = 'delivered' | 'partial' | 'rejected'

export type TransportPodRecordStatus = 'draft' | 'finalized'

export interface TransportPodTripSummary {
  id: number
  trip_number: string
  status: string
  status_label?: string
  delivered_at?: string | null
}

export interface TransportPodOrderSummary {
  id: number
  order_number: string
  status?: string | null
  status_label?: string
}

export interface TransportPodClientSummary {
  id: number
  code?: string | null
  name?: string | null
  name_ar?: string | null
}

export interface TransportPodShipmentSummary {
  id: number
  shipment_number?: string | null
  transaction_number?: string | null
  bl_number?: string | null
  bayan_number?: string | null
}

export interface TransportPodContainerSummary {
  id: number
  container_number?: string | null
  container_size?: string | null
  container_type?: string | null
}

export interface TransportPodUserSummary {
  id: number
  name: string
}

/** Evidence file as returned by Backend (`{ url }` only — no storage path). */
export interface TransportPodEvidenceFile {
  url: string | null
}

/** Signed scan/photo metadata — private storage path never exposed. */
export interface TransportPodSignedFile {
  original_filename?: string | null
  mime_type?: string | null
  file_size?: number | null
  uploaded_at?: string | null
  uploaded_by?: TransportPodUserSummary | null
}

/** Backend document payload. Transport/customer price is never included. */
export interface TransportPodDocument {
  company_name?: string | null
  company_phone?: string | null
  company_email?: string | null
  transaction_number?: string | null
  client_name?: string | null
  bl_number?: string | null
  bayan_number?: string | null
  container_number?: string | null
  trip_number?: string | null
  driver_name?: string | null
  vehicle_plate?: string | null
  pickup?: string | null
  delivery?: string | null
  cargo_description?: string | null
  package_quantity?: string | number | null
  weight_kg?: string | number | null
  receiver_name?: string | null
  receiver_phone?: string | null
  delivered_at?: string | null
  delivery_status?: string | null
  remarks?: string | null
  has_signature?: boolean
  has_stamp?: boolean
  has_signed_pod?: boolean
}

export interface TransportPod extends BaseEntity {
  pod_number: string
  transport_order_id?: number | null
  transport_trip_id?: number | null
  shipment_container_id?: number | null
  container?: TransportPodContainerSummary | null
  trip?: TransportPodTripSummary | null
  order?: TransportPodOrderSummary | null
  client?: TransportPodClientSummary | null
  shipment?: TransportPodShipmentSummary | null
  document?: TransportPodDocument | null
  receiver_name?: string | null
  receiver_phone?: string | null
  receiver_job_title?: string | null
  delivered_at?: string | null
  delivery_status?: TransportPodDeliveryStatus | string | null
  delivery_status_label?: string | null
  status?: TransportPodRecordStatus | string | null
  status_label?: string | null
  finalized?: boolean
  finalized_at?: string | null
  /** Set once the transport officer sent this POD to the driver. */
  sent_to_driver_at?: string | null
  delivered_quantity?: string | number | null
  shortage_quantity?: string | number | null
  damaged_quantity?: string | number | null
  notes?: string | null
  signature?: TransportPodEvidenceFile | null
  stamp?: TransportPodEvidenceFile | null
  signed_pod?: TransportPodSignedFile | null
  /** Backend remains the authority. PDF generation does not lock editing. */
  editable: boolean
  pdf_generated: boolean
  pdf_ready: boolean
  pdf_generated_at?: string | null
  download_filename?: string | null
  created_by?: number | null
  updated_by?: number | null
  created_by_user?: TransportPodUserSummary | null
  updated_by_user?: TransportPodUserSummary | null
}

export type TransportPodDetails = TransportPod

export interface CreateTransportPodPayload {
  shipment_container_id?: number | null
  receiver_name?: string | null
  receiver_phone?: string | null
  receiver_job_title?: string | null
  delivered_at?: string | null
  delivery_status?: TransportPodDeliveryStatus | null
  delivered_quantity?: number | null
  shortage_quantity?: number | null
  damaged_quantity?: number | null
  notes?: string | null
}

export type UpdateTransportPodPayload = Partial<CreateTransportPodPayload>

export type FinalizeTransportPodPayload = Partial<CreateTransportPodPayload>

export interface TransportPodPdfDownloadResult {
  blob: Blob
  filename: string
}

export interface TransportPodMutationScope {
  tripId?: number
  orderId?: number
  podId?: number
  shipmentContainerId?: number | null
}

export interface TransportPodPdfFallbackContext {
  clientName?: string | null
  containerNumber?: string | null
  transactionNumber?: string | null
  downloadFilename?: string | null
}
