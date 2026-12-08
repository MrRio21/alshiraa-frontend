import { z } from 'zod'

export const serviceSchema = z.object({
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().max(255),
  is_active: z.boolean(),
})

export type ServiceFormInput = z.infer<typeof serviceSchema>
