import { z } from 'zod'

const billingUnits = ['fixed', 'day', 'unit', 'ton', 'hour'] as const

export const yardServiceRateSchema = z.object({
  yard_id: z.number().int().positive('الساحة مطلوبة'),
  service_code: z.string().min(1, 'كود الخدمة مطلوب').max(100),
  service_name_ar: z.string().min(2, 'الاسم بالعربية مطلوب').max(255),
  service_name_en: z.string().max(255).optional().or(z.literal('')),
  billing_unit: z.enum(billingUnits),
  rate: z.number().nonnegative('السعر يجب أن يكون رقمًا موجبًا'),
  currency_code: z.string().min(3).max(3).optional().or(z.literal('')),
  is_active: z.boolean().optional(),
})

export type YardServiceRateFormInput = z.infer<typeof yardServiceRateSchema>
