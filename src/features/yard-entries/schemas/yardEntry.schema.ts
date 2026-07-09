import { z } from 'zod'

export const yardEntrySchema = z.object({
  entry_reference_number: z.string().min(1, 'رقم المرجع مطلوب').max(100),
  entry_type: z.number().int().min(0).max(2),
  yard_slot_id: z.number().int().positive('الموقع مطلوب'),
  client_id: z.number().int().positive('العميل مطلوب'),
  goods_description: z.string().max(1000).optional().or(z.literal('')),
  inspection_notes: z.string().max(1000).optional().or(z.literal('')),
  special_instructions: z.string().max(1000).optional().or(z.literal('')),
  weight_kg: z.number().nonnegative().optional().nullable(),
  volume_cbm: z.number().nonnegative().optional().nullable(),
  packages_count: z.number().int().nonnegative().optional().nullable(),
  seal_number: z.string().max(100).optional().or(z.literal('')),
  driver_name: z.string().max(255).optional().or(z.literal('')),
  driver_phone: z.string().max(30).optional().or(z.literal('')),
  vehicle_plate: z.string().max(50).optional().or(z.literal('')),
  transport_notice_number: z.string().max(100).optional().or(z.literal('')),
  scanned_by_device: z.string().max(100).optional().or(z.literal('')),
  condition_status: z.number().int().min(0).max(2).optional(),
  storage_type: z.number().int().min(0).max(1).optional(),
  pricing_basis: z.number().int().min(0).max(2).optional(),
  price: z.number().nonnegative().optional().nullable(),
  grace_period_hours: z.number().int().nonnegative().optional().nullable(),
  is_hazardous: z.boolean().optional(),
  is_refrigerated: z.boolean().optional(),
  needs_special_handling: z.boolean().optional(),
  entry_date: z.string().optional(),
})

export type YardEntryFormInput = z.infer<typeof yardEntrySchema>
