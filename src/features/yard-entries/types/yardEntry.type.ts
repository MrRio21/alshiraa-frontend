import type { YardSlot } from '@/features/yards/types/yardSlot.type'

export type YardEntryType = 0 | 1 | 2
export type YardEntryStatus = 0 | 1 | 2
export type YardEntryCondition = 0 | 1 | 2
export type YardStorageType = 0 | 1
export type YardPricingBasis = 0 | 1 | 2

export const ENTRY_TYPE_LABELS: Record<YardEntryType, string> = {
  0: 'حاوية',
  1: 'بضاعة',
  2: 'مركبة',
}

export const ENTRY_STATUS_LABELS: Record<YardEntryStatus, string> = {
  0: 'داخل الساحة',
  1: 'خرج',
  2: 'معلّق',
}

export const ENTRY_STATUS_COLORS: Record<YardEntryStatus, string> = {
  0: 'bg-blue-100 text-blue-700',
  1: 'bg-slate-100 text-slate-600',
  2: 'bg-amber-100 text-amber-700',
}

export const CONDITION_LABELS: Record<YardEntryCondition, string> = {
  0: 'سليم',
  1: 'تالف',
  2: 'تلف جزئي',
}

export const STORAGE_TYPE_LABELS: Record<YardStorageType, string> = {
  0: 'مدفوع',
  1: 'مجاني',
}

export const PRICING_BASIS_LABELS: Record<YardPricingBasis, string> = {
  0: 'يومي',
  1: 'ساعي',
  2: 'مقطوع',
}

export interface YardEntry {
  id: number
  entry_reference_number: string
  entry_type: YardEntryType
  yard_slot_id: number
  client_id: number
  status: YardEntryStatus
  condition_status: YardEntryCondition
  storage_type: YardStorageType
  pricing_basis: YardPricingBasis
  price: number | null
  grace_period_hours: number | null
  weight_kg: number | null
  volume_cbm: number | null
  packages_count: number | null
  seal_number: string | null
  driver_name: string | null
  driver_phone: string | null
  vehicle_plate: string | null
  transport_notice_number: string | null
  goods_description: string | null
  inspection_notes: string | null
  special_instructions: string | null
  scanned_by_device: string | null
  container_id: number | null
  shipment_id: number | null
  is_hazardous: boolean
  is_refrigerated: boolean
  needs_special_handling: boolean
  entry_date: string
  created_by: number
  batch_reference: string | null
  created_at: string
  updated_at: string
  // relations — the API resource returns snake_case keys (yard_slot, created_by_user);
  // the camelCase aliases are kept for backward compatibility with older screens.
  yard_slot?: YardSlot
  yardSlot?: YardSlot
  client?: { id: number; name: string; name_ar: string }
  container?: { id: number; container_number: string } | null
  shipment?: { id: number; shipment_number?: string } | null
  created_by_user?: { id: number; name: string } | null
  createdBy?: { id: number; name: string } | null
  exit?: import('./yardExit.type').YardExit | null
}

/** Reads the yard slot relation regardless of API casing (yard_slot vs yardSlot). */
export function getEntrySlot(entry: YardEntry): YardSlot | undefined {
  return entry.yard_slot ?? entry.yardSlot
}

export interface CreateYardEntryInput {
  entry_reference_number: string
  entry_type: YardEntryType
  yard_slot_id: number
  client_id: number
  container_id?: number | null
  shipment_id?: number | null
  goods_description?: string | null
  inspection_notes?: string | null
  special_instructions?: string | null
  weight_kg?: number | null
  volume_cbm?: number | null
  packages_count?: number | null
  seal_number?: string | null
  driver_name?: string | null
  driver_phone?: string | null
  vehicle_plate?: string | null
  transport_notice_number?: string | null
  scanned_by_device?: string | null
  condition_status?: YardEntryCondition
  storage_type?: YardStorageType
  pricing_basis?: YardPricingBasis
  price?: number | null
  grace_period_hours?: number | null
  is_hazardous?: boolean
  is_refrigerated?: boolean
  needs_special_handling?: boolean
  entry_date?: string
}

export interface UpdateYardEntryInput {
  entry_reference_number?: string
  entry_type?: YardEntryType
  client_id?: number
  container_id?: number | null
  shipment_id?: number | null
  goods_description?: string | null
  inspection_notes?: string | null
  special_instructions?: string | null
  weight_kg?: number | null
  volume_cbm?: number | null
  packages_count?: number | null
  seal_number?: string | null
  driver_name?: string | null
  driver_phone?: string | null
  vehicle_plate?: string | null
  transport_notice_number?: string | null
  scanned_by_device?: string | null
  condition_status?: YardEntryCondition
  storage_type?: YardStorageType
  pricing_basis?: YardPricingBasis
  price?: number | null
  grace_period_hours?: number | null
  is_hazardous?: boolean
  is_refrigerated?: boolean
  needs_special_handling?: boolean
  entry_date?: string
}

export interface YardEntryListParams {
  page?: number
  per_page?: number
  search?: string
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
  yard_slot_id?: number
  client_id?: number
  status?: number
  entry_type?: number
  batch_reference?: string
}
