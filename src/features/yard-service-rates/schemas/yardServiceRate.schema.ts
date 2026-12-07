import { z } from 'zod'

export const yardServiceRateSchema = z.object({
  yard_id: z.number().int().positive('الساحة مطلوبة'),
  yard_service_id: z.number().int().positive('اختر الخدمة'),
  rate: z.number().nonnegative('السعر يجب أن يكون رقمًا موجبًا'),
  currency_code: z.string().min(3).max(3).optional().or(z.literal('')),
  is_active: z.boolean().optional(),
})

export type YardServiceRateFormInput = z.infer<typeof yardServiceRateSchema>
