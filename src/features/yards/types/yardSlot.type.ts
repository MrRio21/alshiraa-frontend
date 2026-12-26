import { t } from '@/i18n/t'
export type YardSlotStatus = 'available' | 'occupied' | 'reserved' | 'maintenance' | 'inactive'

export const YARD_SLOT_STATUSES: YardSlotStatus[] = [
  'available',
  'occupied',
  'reserved',
  'maintenance',
  'inactive',
]

export const YARD_SLOT_STATUS_LABELS: Record<YardSlotStatus, string> = {
  available: 'متاح',
  occupied: 'مشغول',
  reserved: 'محجوز',
  maintenance: 'صيانة',
  inactive: 'غير نشط',
}

export const YARD_SLOT_STATUS_COLORS: Record<YardSlotStatus, string> = {
  available: 'bg-emerald-100 text-emerald-700',
  occupied: 'bg-red-100 text-red-700',
  reserved: 'bg-amber-100 text-amber-700',
  maintenance: 'bg-orange-100 text-orange-700',
  inactive: 'bg-slate-100 text-slate-600',
}

export interface YardSlot {
  id: number
  yard_id: number
  /** Set when a zone owns the slot: its code and number follow the zone. */
  yard_zone_id?: number | null
  slot_code: string
  slot_type: string | null
  zone: string | null
  row: string | null
  column: string | null
  slot_number: string | null
  /** Set by backend on check-in/out — display only, never send from operational forms. */
  active_entry_id?: number | null
  capacity_units: number | null
  status: YardSlotStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CreateYardSlotInput {
  slot_code: string
  slot_type?: string | null
  zone?: string | null
  row?: string | null
  column?: string | null
  slot_number?: string | null
  capacity_units?: number | null
  status?: YardSlotStatus
  notes?: string | null
}

export type UpdateYardSlotInput = Partial<CreateYardSlotInput>

export function getSlotStatusLabel(status: string | null | undefined): string {
  if (!status) return '—'
  return t(YARD_SLOT_STATUS_LABELS[status as YardSlotStatus]) ?? status
}

export function getSlotLayoutLabel(slot: Pick<YardSlot, 'zone' | 'row' | 'column' | 'slot_number'>): string | null {
  const parts = [slot.zone, slot.row, slot.column].filter(Boolean)
  if (parts.length === 0 && !slot.slot_number) return null
  const layout = parts.length > 0 ? parts.join(' / ') : null
  if (layout && slot.slot_number) return `${layout} · ${slot.slot_number}`
  return layout ?? slot.slot_number ?? null
}
