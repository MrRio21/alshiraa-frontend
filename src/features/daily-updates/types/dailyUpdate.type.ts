import type { PaginationParams } from '@/types/api.type'
import type { Agent, FreightForwarder, Port } from '@/features/master-data/types'
import type { Client } from '@/features/clients/types/client.type'
import type { ClientBranch } from '@/features/client-branches/types/clientBranch.type'

export interface DailyUpdateUserRef {
  id: number
  name: string
  email: string
}

export interface DailyUpdateLookupStatus {
  id: number
  name?: string
  name_ar: string
  name_en: string | null
  created_at?: string
  updated_at?: string
}

/** Follow-up Daily Update DO link codes. Response may still return legacy 0/1. */
export type DailyUpdateDoStatusCode = 'not_linked' | 'linked'
export type DailyUpdateDoStatus = DailyUpdateDoStatusCode | 0 | 1 | '0' | '1'
export type DailyUpdateCuttingStatus = 'not_started' | 'in_progress' | 'completed'

/** Row shape from GET /daily-updates (DailyUpdateDashboardResource). */
export interface DailyUpdateDashboardItem {
  shipment_id: number
  bayan_number: string | null
  transaction_number: string | null
  bl_number: string | null
  client: Pick<Client, 'id' | 'name_ar' | 'name_en' | 'name'> | null
  sub_client: Pick<ClientBranch, 'id' | 'name_ar' | 'name_en' | 'name'> | null
  agent: Pick<Agent, 'id' | 'name_ar' | 'name_en'> | null
  freight_forwarder: Pick<FreightForwarder, 'id' | 'name_ar' | 'name_en'> | null
  transaction_date_hijri: string | null
  latest_update_date: string | null
  vessel_status_id: number | null
  vessel_status: DailyUpdateLookupStatus | null
  port: Pick<Port, 'id' | 'code' | 'name_ar' | 'name_en' | 'name'> | null
  customs_payment_status: number | null
  customs_payment_status_label: string | null
  customs_fees_amount: number | null
  clearance_status_id: number | null
  clearance_status: DailyUpdateLookupStatus | null
  delivery_order_status: DailyUpdateDoStatus
  delivery_order_status_label: string | null
  delivery_order_expiry_date: string | null
  delivery_order_number?: string | null
  has_ground_rent: boolean
  ground_rent_amount: number | null
  notes: string | null
  latest_update_id: number | null
  created_by_user: DailyUpdateUserRef | null
  expected_arrival_at?: string | null
}

/** Full record from GET /daily-updates/{id} and history (ShipmentDailyUpdateResource). */
export interface ShipmentDailyUpdate {
  id: number
  shipment_id: number
  update_date: string
  update_date_hijri: string | null
  vessel_status_id: number | null
  vessel_status: DailyUpdateLookupStatus | null
  clearance_status_id: number | null
  clearance_status: DailyUpdateLookupStatus | null
  customs_payment_status: number | null
  customs_payment_status_label: string | null
  customs_fees_amount: number | null
  delivery_order_status: DailyUpdateDoStatus
  delivery_order_status_label: string | null
  delivery_order_expiry_date: string | null
  delivery_order_number?: string | null
  delivery_order_linked_at?: string | null
  delivery_order_issued_at?: string | null
  expected_arrival_at?: string | null
  cutting_status?: DailyUpdateCuttingStatus | null
  is_client_visible?: boolean | number | null
  internal_note?: string | null
  agent_id?: number | null
  agent?: Pick<Agent, 'id' | 'name_ar' | 'name_en'> | null
  container_return_email?: string | null
  delivery_order_notes?: string | null
  has_ground_rent: boolean
  ground_rent_amount: number | null
  notes: string | null
  created_by: number | null
  created_by_user: DailyUpdateUserRef | null
  updated_by: number | null
  updated_by_user: DailyUpdateUserRef | null
  created_at: string
  updated_at: string
}

export interface DailyUpdateListParams extends PaginationParams {
  client_id?: number
  sub_client_id?: number
  clearance_status_id?: number
  vessel_status_id?: number
  port_of_entry_id?: number
  customs_payment_status?: number
  delivery_order_status?: number
  has_ground_rent?: boolean
  update_date_from?: string
  update_date_to?: string
  created_by?: number
}

export interface CreateDailyUpdatePayload {
  update_date?: string
  delivery_order_status?: number | DailyUpdateDoStatusCode
  update_date_hijri?: string | null
  vessel_status_id?: number | null
  clearance_status_id?: number | null
  customs_payment_status?: number | null
  customs_fees_amount?: number | null
  delivery_order_expiry_date?: string | null
  has_ground_rent?: boolean
  ground_rent_amount?: number | null
  notes?: string | null
  expected_arrival_at?: string | null
  delivery_order_number?: string | null
  delivery_order_linked_at?: string | null
  cutting_status?: DailyUpdateCuttingStatus | null
  is_client_visible?: boolean
  internal_note?: string | null
  agent_id?: number | null
  container_return_email?: string | null
  delivery_order_notes?: string | null
  delivery_order_issued_at?: string | null
}

export type UpdateDailyUpdatePayload = Partial<CreateDailyUpdatePayload>

export interface DailyUpdateSharePayload {
  channel: 'whatsapp' | 'email'
  recipient?: string
  subject?: string
  additional_message?: string
}

export interface DailyUpdateShareResponse {
  channel: string
  status: string
  recipient?: string
  whatsapp_url?: string
  message?: string
  share_id?: number
}

export interface DailyUpdateFilterState {
  client_id: string
  sub_client_id: string
  clearance_status_id: string
  vessel_status_id: string
  port_of_entry_id: string
  customs_payment_status: string
  delivery_order_status: string
  has_ground_rent: string
  update_date_from: string
  update_date_to: string
  created_by: string
}

export const EMPTY_DAILY_UPDATE_FILTERS: DailyUpdateFilterState = {
  client_id: '',
  sub_client_id: '',
  clearance_status_id: '',
  vessel_status_id: '',
  port_of_entry_id: '',
  customs_payment_status: '',
  delivery_order_status: '',
  has_ground_rent: '',
  update_date_from: '',
  update_date_to: '',
  created_by: '',
}
