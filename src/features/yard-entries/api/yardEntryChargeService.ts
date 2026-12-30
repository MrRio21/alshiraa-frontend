import { axiosInstance } from '@/lib/axios'
import type { YardBillingUnit } from '@/features/yard-service-rates/types/yardServiceRate.type'

/** One service line on a yard entry (`/yard-entries/{id}/services`). */
export interface YardEntryCharge {
  id: number
  yard_entry_id: number
  yard_service_rate_id: number
  yard_service_id: number | null
  service_code: string | null
  service_name: string | null
  billing_unit: YardBillingUnit | null
  quantity: string | number
  /** Yard rate frozen when the line was added. */
  unit_rate: string | number
  total_amount: string | number
  notes: string | null
  created_at: string
}

export interface AddYardEntryChargeInput {
  yard_service_id: number
  quantity: number
  notes?: string | null
}

export const yardEntryChargeService = {
  list: async (entryId: number): Promise<YardEntryCharge[]> => {
    const res = await axiosInstance.get<YardEntryCharge[]>(`/yard-entries/${entryId}/services`)
    return res.data
  },
  add: async (entryId: number, data: AddYardEntryChargeInput): Promise<YardEntryCharge> => {
    const res = await axiosInstance.post<YardEntryCharge>(`/yard-entries/${entryId}/services`, data)
    return res.data
  },
  update: async (
    entryId: number,
    chargeId: number,
    data: { quantity?: number; notes?: string | null; correction_reason?: string }
  ): Promise<YardEntryCharge> => {
    const res = await axiosInstance.put<YardEntryCharge>(`/yard-entries/${entryId}/services/${chargeId}`, data)
    return res.data
  },
  remove: async (entryId: number, chargeId: number, reason: string): Promise<void> => {
    await axiosInstance.delete(`/yard-entries/${entryId}/services/${chargeId}`, { data: { correction_reason: reason } })
  },
}
