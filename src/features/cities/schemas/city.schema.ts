import { z } from 'zod'

export const citySchema = z.object({
  country_id: z.number().int().positive('الدولة مطلوبة'),
  code: z.string().max(50).optional().or(z.literal('')),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(150),
  name_en: z.string().max(150).optional().or(z.literal('')),
  is_active: z.boolean(),
})

export type CityFormInput = z.infer<typeof citySchema>
