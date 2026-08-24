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
  slot_code: string
  slot_type: string | null
  capacity_units: number | null
  status: YardSlotStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface CreateYardSlotInput {
  slot_code: string
  slot_type?: string | null
  capacity_units?: number | null
  status?: YardSlotStatus
  notes?: string | null
}

export type UpdateYardSlotInput = Partial<CreateYardSlotInput>
