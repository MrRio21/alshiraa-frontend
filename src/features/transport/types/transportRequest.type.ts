import type { BaseEntity, PaginationParams } from '@/types/api.type'
import type { CargoCategory } from '@/features/contracts/types/contract.type'

export type TransportRequestStatus =
  | 'new'
  | 'accepted'
  | 'planned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'

export type TransportRequestPriority = 'normal' | 'high' | 'urgent'

export type TransportExecutionType = 'company' | 'external'

export interface TransportRequestShipmentSummary {
  id: number
  shipment_number?: string | null
  transaction_number?: string | null
  bl_number?: string | null
}

export interface TransportRequestClientSummary {
  id: number
  code?: string | null
  name?: string | null
  name_ar?: string | null
}

export interface TransportRequestCitySummary {
  id: number
  name_ar?: string | null
  name_en?: string | null
  code?: string | null
}

export interface TransportRequestContractSummary {
  id: number
  contract_number?: string | null
}

export interface TransportRequest extends BaseEntity {
  request_number?: string | null
  shipment_id: number
  shipment?: TransportRequestShipmentSummary | null
  client_id?: number | null
  client?: TransportRequestClientSummary | null
  pickup_city_id?: number | null
  pickup_city?: TransportRequestCitySummary | null
  delivery_city_id?: number | null
  delivery_city?: TransportRequestCitySummary | null
  cargo_category?: CargoCategory | string | null
  priority: TransportRequestPriority | string
  priority_label?: string
  status: TransportRequestStatus
  status_label?: string
  notes?: string | null
  transport_order_id?: number | null
  missing_requirements?: string[] | null
}

export type TransportRequestListItem = TransportRequest
export type TransportRequestDetails = TransportRequest

export interface TransportRequestListParams extends Omit<PaginationParams, 'status'> {
  search?: string
  status?: TransportRequestStatus | ''
  shipment_id?: number
  client_id?: number
  pickup_city_id?: number
  delivery_city_id?: number
  cargo_category?: CargoCategory | string
  requested_from?: string
  requested_to?: string
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}

export interface CreateTransportRequestPayload {
  shipment_id: number
  priority?: TransportRequestPriority
  notes?: string | null
}

export interface UpdateTransportRequestPayload {
  priority?: TransportRequestPriority
  notes?: string | null
}

export interface CancelTransportRequestPayload {
  notes?: string | null
}

export interface ConvertTransportRequestPayload {
  execution_type: TransportExecutionType
  client_contract_id?: number | null
  customer_price?: number | null
  currency_code?: string | null
}
