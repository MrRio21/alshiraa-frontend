import { z } from 'zod'

export const PORT_TYPES = ['sea', 'air', 'land'] as const

export const portSchema = z.object({
  code: z.string().trim().min(1, 'كود الميناء مطلوب').max(50),
  name_ar: z.string().trim().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().trim().max(255).optional().or(z.literal('')),
  port_type: z.enum(PORT_TYPES),
  country_id: z.number().int().positive('الدولة مطلوبة'),
  city_id: z.number().int().positive().nullable().optional(),
  is_active: z.boolean(),
})

export type PortFormInput = z.infer<typeof portSchema>
