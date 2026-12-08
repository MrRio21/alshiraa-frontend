import type { BaseEntity } from '@/types/api.type'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import type { City } from '@/features/cities/types/city.type'
import type { ShipmentStage } from './shipment.type'

export type PaymentResponsibility = 'client' | 'company'

export interface TransferStageInput {
  to_stage: ShipmentStage
  use_override?: boolean
  notes?: string | null
}

export interface ShipmentDocument extends BaseEntity {
  shipment_id: number
  /** Set when the file belongs to one container (client POD, Fasah appointment). */
  shipment_container_id?: number | null
  document_type_id: number
  /** Name typed for an extra ("other attachment") file. */
  title?: string | null
  document_type?: DocumentType | null
  file_path: string | null
  file_url: string | null
  original_name: string | null
  mime_type: string | null
  file_size: number | null
  is_client_visible: boolean
  uploaded_by: number | null
}

export interface UploadShipmentDocumentInput {
  document_type_id: number
  file: File
  shipment_container_id?: number | null
  title?: string | null
  is_client_visible?: boolean
  original_name?: string
}

export interface ShipmentDeliveryDetail extends BaseEntity {
  shipment_id: number
  pickup_city_id: number | null
  pickup_city?: City | null
  delivery_city_id: number | null
  delivery_city?: City | null
  recipient_name: string | null
  recipient_phone: string
  location_url: string | null
  requested_delivery_at: string | null
  delivery_notes: string | null
  updated_by: number | null
}
