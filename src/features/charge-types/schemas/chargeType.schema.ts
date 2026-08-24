import { z } from 'zod'

export const chargeTypeSchema = z.object({
  code: z.string().min(1, 'الكود مطلوب').max(100),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255).optional().or(z.literal('')),
  is_active: z.boolean(),
})

export type ChargeTypeFormInput = z.infer<typeof chargeTypeSchema>
