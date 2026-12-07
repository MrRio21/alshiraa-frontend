import type { YardSlotStatus } from '../types/yardSlot.type'

/**
 * Slot status colours, per the GS TRANS identity: red is never a status colour.
 * Occupied = navy (the yard is doing its job), available = green,
 * reserved = amber (attention), maintenance = steel, inactive = silver.
 */
export const SLOT_STATUS_FILL: Record<YardSlotStatus, string> = {
  occupied: 'bg-navy-700',
  available: 'bg-brand-green',
  reserved: 'bg-brand-amber',
  maintenance: 'bg-brand-steel',
  inactive: 'bg-navy-200',
}

export const SLOT_STATUS_ORDER: YardSlotStatus[] = ['occupied', 'reserved', 'available', 'maintenance', 'inactive']

export const SLOT_STATUS_SHORT_LABEL: Record<YardSlotStatus, string> = {
  occupied: 'مشغول',
  available: 'متاح',
  reserved: 'محجوز',
  maintenance: 'صيانة',
  inactive: 'غير نشط',
}

/** Occupied share of the usable slots (inactive slots excluded), 0–100. */
export function occupancyPercent(occupied: number, usable: number): number {
  return usable > 0 ? Math.round((occupied / usable) * 100) : 0
}
