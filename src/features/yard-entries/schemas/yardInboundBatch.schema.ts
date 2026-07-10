import { z } from 'zod'

export const yardInboundBatchSchema = z.object({
  client_id: z.number().int().positive('العميل مطلوب'),
  batch_reference: z.string().min(1, 'رقم البوليصة/المرجع مطلوب').max(100),
  entry_type: z.number().int().min(0).max(2),
  goods_description: z.string().max(1000).optional().or(z.literal('')),
  driver_name: z.string().max(255).optional().or(z.literal('')),
  driver_phone: z.string().max(30).optional().or(z.literal('')),
  vehicle_plate: z.string().max(50).optional().or(z.literal('')),
  is_hazardous: z.boolean().optional(),
  is_refrigerated: z.boolean().optional(),
})

export type YardInboundBatchFormInput = z.infer<typeof yardInboundBatchSchema>
