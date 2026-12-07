import type { YardSlot } from '@/features/yards/types/yardSlot.type'
import type { ShipmentContainer } from '@/features/transport/types/shipment.type'
import type { Yard } from '@/features/yards/types/yard.type'
import { t } from '@/i18n/t'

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
  cancelled: 'ملغي',
}

export const ENTRY_STATUS_COLORS: Record<YardEntryStatus, string> = {
  active: 'bg-blue-100 text-blue-700',
  reserved: 'bg-amber-100 text-amber-700',
  exited: 'bg-slate-100 text-slate-600',
  cancelled: 'bg-slate-200 text-slate-600',
}

/** Integer condition_status values accepted by current StoreYardEntryRequest. */
export const CONDITION_STATUS_OPTIONS = [
  { value: 0, label: 'سليم' },
  { value: 1, label: 'تالف' },
  { value: 2, label: 'تالف جزئياً' },
] as const

/** Integer storage_type values accepted by current StoreYardEntryRequest. */
export const STORAGE_TYPE_OPTIONS = [
  { value: 0, label: 'مدفوع' },
  { value: 1, label: 'مجاني' },
] as const

/** Integer pricing_basis values accepted by current StoreYardEntryRequest. */
export const PRICING_BASIS_OPTIONS = [
  { value: 0, label: 'تخزين يومي' },
  { value: 1, label: 'بالساعة' },
  { value: 2, label: 'مبلغ ثابت' },
] as const

export interface YardEntry {
  id: number
  entry_number: string
  entry_reference_number: string | null
  batch_reference: string | null
  yard_id: number
  yard_slot_id: number | null
  shipment_id: number | null
  shipment_container_id: number | null
  container_id: number | null
  transport_order_id: number | null
  client_id: number | null
  external_reference: string | null
  external_customer_name: string | null
  item_description: string | null
  goods_description: string | null
  entry_type: YardEntryType
  entry_date: string | null
  entered_at: string
  expected_exit_at: string | null
  weight_kg: number | null
  volume_cbm: number | null
  packages_count: number | null
  seal_number: string | null
  driver_name: string | null
  driver_phone: string | null
  vehicle_plate: string | null
  transport_notice_number: string | null
  condition_status: number | null
  inspection_notes: string | null
  storage_type: number | null
  pricing_basis: number | null
  price: number | null
  grace_period_hours: number | null
  is_hazardous: boolean
  is_refrigerated: boolean
  needs_special_handling: boolean
  special_instructions: string | null
  scanned_by_device: string | null
  free_days: number
  status: YardEntryStatus
  condition_on_entry: string | null
  notes: string | null
  created_at: string
  updated_at: string
  yard?: Pick<Yard, 'id' | 'code' | 'name_ar' | 'name' | 'name_en'> | null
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

export function getEntryYardName(entry: YardEntry): string {
  if (entry.yard?.name) return entry.yard.name
  if (entry.yard?.name_ar) return entry.yard.name_ar
  if (entry.yard?.code) return entry.yard.code
  return '—'
}

export function getEntryCargoLabel(entry: YardEntry): string {
  return (
    entry.shipment_container?.container_number ||
    entry.item_description ||
    entry.goods_description ||
    entry.external_reference ||
    '—'
  )
}

export function getConditionStatusLabel(value: number | null | undefined): string {
  if (value == null) return '—'
  return t(CONDITION_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? String(value))
}

export function getStorageTypeLabel(value: number | null | undefined): string {
  if (value == null) return '—'
  return t(STORAGE_TYPE_OPTIONS.find((option) => option.value === value)?.label ?? String(value))
}

export function getPricingBasisLabel(value: number | null | undefined): string {
  if (value == null) return '—'
  return t(PRICING_BASIS_OPTIONS.find((option) => option.value === value)?.label ?? String(value))
}

export interface CreateYardEntryInput {
  entry_number: string
  yard_id: number
  yard_slot_id?: number | null
  shipment_id?: number | null
  shipment_container_id?: number | null
  transport_order_id?: number | null
  client_id?: number | null
  entry_reference_number?: string | null
  batch_reference?: string | null
  external_reference?: string | null
  external_customer_name?: string | null
  item_description?: string | null
  goods_description?: string | null
  entry_type?: YardEntryType
  entry_date?: string | null
  entered_at?: string
  expected_exit_at?: string | null
  weight_kg?: number | null
  volume_cbm?: number | null
  packages_count?: number | null
  seal_number?: string | null
  driver_name?: string | null
  driver_phone?: string | null
  vehicle_plate?: string | null
  transport_notice_number?: string | null
  condition_status?: number | null
  inspection_notes?: string | null
  storage_type?: number | null
  pricing_basis?: number | null
  price?: number | null
  grace_period_hours?: number | null
  is_hazardous?: boolean
  is_refrigerated?: boolean
  needs_special_handling?: boolean
  special_instructions?: string | null
  scanned_by_device?: string | null
  free_days?: number
  condition_on_entry?: string | null
  notes?: string | null
}

export type UpdateYardEntryInput = Omit<
  CreateYardEntryInput,
  'entry_number' | 'yard_id' | 'yard_slot_id'
> & {
  entry_number?: string
  yard_id?: number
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
