import type { YardSlot } from '@/features/yards/types/yardSlot.type'
import type { ShipmentContainer } from '@/features/shipments/types/shipment.type'

export type YardEntryType = 'shipment' | 'transport' | 'standalone'
export type YardEntryStatus = 'active' | 'reserved' | 'exited' | 'cancelled'

export const ENTRY_TYPES: YardEntryType[] = ['shipment', 'transport', 'standalone']

export const ENTRY_TYPE_LABELS: Record<YardEntryType, string> = {
  shipment: 'شحنة',
  transport: 'نقل',
  standalone: 'مستقل',
}

export const ENTRY_STATUSES: YardEntryStatus[] = ['active', 'reserved', 'exited', 'cancelled']

export const ENTRY_STATUS_LABELS: Record<YardEntryStatus, string> = {
  active: 'داخل الساحة',
  reserved: 'محجوز',
  exited: 'خرج',
  cancelled: 'ملغى',
}

export const ENTRY_STATUS_COLORS: Record<YardEntryStatus, string> = {
  active: 'bg-blue-100 text-blue-700',
  reserved: 'bg-amber-100 text-amber-700',
  exited: 'bg-slate-100 text-slate-600',
  cancelled: 'bg-red-100 text-red-700',
}

export interface YardEntry {
  id: number
  entry_number: string
  yard_id: number
  yard_slot_id: number | null
  shipment_container_id: number | null
  shipment_id: number | null
  transport_order_id: number | null
  client_id: number | null
  external_reference: string | null
  external_customer_name: string | null
  item_description: string | null
  condition_on_entry: string | null
  notes: string | null
  entry_type: YardEntryType
  status: YardEntryStatus
  entered_at: string
  expected_exit_at: string | null
  free_days: number
  created_at: string
  updated_at: string
  yard?: { id: number; code?: string; name_ar: string; name?: string } | null
  yard_slot?: YardSlot
  yardSlot?: YardSlot
  client?: { id: number; name?: string; name_ar: string } | null
  shipment_container?: ShipmentContainer | null
  shipment?: { id: number; transaction_number?: string; shipment_number?: string } | null
  created_by_user?: { id: number; name: string } | null
  exit?: import('./yardExit.type').YardExit | null
}

/** Reads the yard slot relation regardless of API casing (yard_slot vs yardSlot). */
export function getEntrySlot(entry: YardEntry): YardSlot | undefined {
  return entry.yard_slot ?? entry.yardSlot
}

export interface CreateYardEntryInput {
  entry_number: string
  yard_id: number
  yard_slot_id?: number | null
  shipment_container_id?: number | null
  shipment_id?: number | null
  transport_order_id?: number | null
  client_id?: number | null
  external_reference?: string | null
  external_customer_name?: string | null
  item_description?: string | null
  condition_on_entry?: string | null
  notes?: string | null
  entry_type?: YardEntryType
  entered_at?: string
  expected_exit_at?: string | null
  free_days?: number
}

export interface UpdateYardEntryInput {
  shipment_container_id?: number | null
  shipment_id?: number | null
  transport_order_id?: number | null
  client_id?: number | null
  external_reference?: string | null
  external_customer_name?: string | null
  item_description?: string | null
  condition_on_entry?: string | null
  notes?: string | null
  entry_type?: YardEntryType
  entered_at?: string
  expected_exit_at?: string | null
  free_days?: number
}

export interface YardEntryListParams {
  page?: number
  per_page?: number
  search?: string
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
  yard_id?: number
  yard_slot_id?: number
  client_id?: number
  external_reference?: string
  status?: YardEntryStatus
  entry_type?: YardEntryType
}
