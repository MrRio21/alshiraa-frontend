import { z } from 'zod'
import { ENTRY_TYPES } from '../types/yardEntry.type'

export const yardEntrySchema = z.object({
  entry_number: z.string().min(1, 'رقم السجل مطلوب').max(100),
  entry_type: z.enum(ENTRY_TYPES),
  yard_id: z.number().int().positive('الساحة مطلوبة').optional(),
  yard_slot_id: z.number().int().positive('الموقع مطلوب').optional(),
  client_id: z.number().int().positive().nullable().optional(),
  shipment_id: z.number().int().positive().nullable().optional(),
  shipment_container_id: z.number().int().positive().nullable().optional(),
  external_reference: z.string().max(100).optional().or(z.literal('')),
  external_customer_name: z.string().max(255).optional().or(z.literal('')),
  item_description: z.string().max(1000).optional().or(z.literal('')),
  condition_on_entry: z.string().max(500).optional().or(z.literal('')),
  notes: z.string().max(1000).optional().or(z.literal('')),
  entered_at: z.string().optional(),
  expected_exit_at: z.string().optional().or(z.literal('')),
  free_days: z.number().int().nonnegative().optional(),
})

export type YardEntryFormInput = z.infer<typeof yardEntrySchema>
