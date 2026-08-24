import { z } from 'zod'

export const countrySchema = z.object({
  iso2: z.string().length(2, 'رمز ISO2 يجب أن يكون حرفين'),
  iso3: z
    .string()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || v.length === 3, 'رمز ISO3 يجب أن يكون 3 أحرف'),
  name_ar: z.string().min(1, 'الاسم بالعربية مطلوب').max(150),
  name_en: z.string().max(150).optional().or(z.literal('')),
  phone_code: z.string().max(10).optional().or(z.literal('')),
  is_active: z.boolean(),
})

export type CountryFormInput = z.infer<typeof countrySchema>
