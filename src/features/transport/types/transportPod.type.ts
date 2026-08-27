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
}

export interface TransportPodUserSummary {
  id: number
  name: string
}

/** Evidence file as returned by Backend (`{ url }` only — no storage path). */
export interface TransportPodEvidenceFile {
  url: string | null
}

export interface TransportPod extends BaseEntity {
  pod_number: string
  transport_trip_id: number
  trip?: TransportPodTripSummary | null
  order?: TransportPodOrderSummary | null
  client?: TransportPodClientSummary | null
  shipment?: TransportPodShipmentSummary | null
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
  delivered_quantity?: string | number | null
  shortage_quantity?: string | number | null
  damaged_quantity?: string | number | null
  notes?: string | null
  signature?: TransportPodEvidenceFile | null
  stamp?: TransportPodEvidenceFile | null
  /** True until a PDF has been generated (`pdf_generated_at` lock). */
  editable: boolean
  pdf_generated: boolean
  pdf_ready: boolean
  pdf_generated_at?: string | null
  created_by?: number | null
  updated_by?: number | null
  created_by_user?: TransportPodUserSummary | null
  updated_by_user?: TransportPodUserSummary | null
}

export type TransportPodDetails = TransportPod

export interface CreateTransportPodPayload {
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
