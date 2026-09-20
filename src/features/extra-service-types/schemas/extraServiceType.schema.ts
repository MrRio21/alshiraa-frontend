import { z } from 'zod'

export const extraServiceTypeSchema = z.object({
  code: z.string().min(1, 'الكود مطلوب').max(100),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().min(1, 'الاسم بالإنجليزية مطلوب').max(255),
  is_active: z.boolean(),
})

export type ExtraServiceTypeFormInput = z.infer<typeof extraServiceTypeSchema>
