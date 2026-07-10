import { z } from 'zod'

export const yardServiceRateSchema = z.object({
  service_key: z.string().min(1, 'مفتاح الخدمة مطلوب').max(100),
  name_ar: z.string().min(2, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  amount: z.number().nonnegative('السعر يجب أن يكون رقمًا موجبًا'),
  pricing_basis: z.number().int().min(0).max(2).optional().nullable(),
  is_active: z.boolean().optional(),
})

export type YardServiceRateFormInput = z.infer<typeof yardServiceRateSchema>
