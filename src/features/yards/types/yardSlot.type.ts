export type YardSlotStatus = 0 | 1 | 2 | 3

export const YARD_SLOT_STATUS_LABELS: Record<YardSlotStatus, string> = {
  0: 'فارغ',
  1: 'مشغول',
  2: 'محجوز',
  3: 'مغلق',
}

export const YARD_SLOT_STATUS_COLORS: Record<YardSlotStatus, string> = {
  0: 'bg-emerald-100 text-emerald-700',
  1: 'bg-red-100 text-red-700',
  2: 'bg-amber-100 text-amber-700',
  3: 'bg-slate-100 text-slate-600',
}

export interface YardSlot {
  id: number
  yard_id: number
  slot_number: string
  zone: string | null
  row: number | null
  column: number | null
  status: YardSlotStatus
  active_entry_id: number | null
  created_at: string
  updated_at: string
}

export interface CreateYardSlotInput {
  slot_number: string
  zone?: string | null
  row?: number | null
  column?: number | null
  status?: YardSlotStatus
}

export type UpdateYardSlotInput = Partial<CreateYardSlotInput>
